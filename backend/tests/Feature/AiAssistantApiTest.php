<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiAssistantApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Config::set('ai.api_key', 'test-key-should-never-leak');
        Config::set('ai.provider', 'openai-compatible');
        Config::set('ai.base_url', 'https://ai.example.test/v1');
        Config::set('ai.model', 'test-model');
        Config::set('ai.timeout', 5);
        Config::set('ai.max_output_tokens', 500);
    }

    /**
     * @return array<string, string>
     */
    private function bearerHeaders(User $user): array
    {
        return [
            'Authorization' => 'Bearer '.$user->createToken('api')->plainTextToken,
        ];
    }

    private function createUser(string $role = User::ROLE_EDITOR, string $email = 'user@example.com'): User
    {
        return User::create([
            'name' => 'Test User',
            'email' => $email,
            'password' => 'password',
            'role' => $role,
        ]);
    }

    private function fakeChatCompletion(string $content): void
    {
        Http::fake([
            'ai.example.test/*' => Http::response([
                'choices' => [
                    ['message' => ['role' => 'assistant', 'content' => $content]],
                ],
            ], 200),
        ]);
    }

    public function test_disabled_when_credentials_absent(): void
    {
        Config::set('ai.api_key', null);
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/ai/status')
            ->assertOk()
            ->assertJsonPath('data.configured', false);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => 'Some text.',
            ])
            ->assertStatus(503)
            ->assertJsonPath('success', false);

        Http::assertNothingSent();
    }

    public function test_status_reports_configuration_without_secrets(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        $response = $this->withHeaders($this->bearerHeaders($admin))
            ->getJson('/api/v1/admin/ai/status');

        $response->assertOk()
            ->assertJsonPath('data.configured', true)
            ->assertJsonPath('data.operations.0', 'generate_article');

        $this->assertStringNotContainsString('test-key-should-never-leak', $response->getContent());
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/v1/admin/ai/status')->assertStatus(401);
        $this->postJson('/api/v1/admin/ai/generate', [
            'operation' => 'rewrite', 'content' => 'Text.',
        ])->assertStatus(401);
    }

    public function test_editor_is_forbidden_from_ai_endpoints(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)->getJson('/api/v1/admin/ai/status')->assertStatus(403);

        $this->fakeChatCompletion('<p>Rewritten.</p>');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite', 'content' => 'Text.',
            ])
            ->assertStatus(403);

        Http::assertNothingSent();
    }

    public function test_generate_article_returns_sanitized_structured_draft(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $this->fakeChatCompletion(
            '{"title":"Calm Career Moves","excerpt":"A short intro.","body":"<p onclick=\\"x\\">Hello <script>alert(1)</script><strong>world</strong> <a href=\\"javascript:alert(1)\\">bad</a> <a href=\\"/insights\\">good</a></p>","seo_title":"Calm Career Moves","seo_description":"Practical career guidance."}'
        );

        $response = $this->withHeaders($this->bearerHeaders($admin))
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'generate_article',
                'topic' => 'Changing careers calmly',
                'tone' => 'professional',
                'length' => 'short',
            ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.title', 'Calm Career Moves')
            ->assertJsonPath('data.excerpt', 'A short intro.')
            ->assertJsonPath('data.seo_title', 'Calm Career Moves');

        $body = $response->json('data.body');
        $this->assertStringContainsString('<strong>world</strong>', $body);
        $this->assertStringNotContainsString('<script', $body);
        $this->assertStringNotContainsString('onclick', $body);
        $this->assertStringNotContainsString('javascript:', $body);
        $this->assertStringContainsString('href="/insights"', $body);
        $this->assertStringNotContainsString('test-key-should-never-leak', $response->getContent());

        Http::assertSent(function (Request $request) {
            return str_contains($request->url(), '/chat/completions')
                && $request->header('Authorization')[0] === 'Bearer test-key-should-never-leak'
                && $request['model'] === 'test-model';
        });
    }

    public function test_rewrite_and_seo_operations_succeed(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        Http::fake([
            'ai.example.test/*' => Http::sequence()
                ->push(['choices' => [['message' => ['role' => 'assistant', 'content' => '<p>Improved <em>text</em>.</p>']]]], 200)
                ->push(['choices' => [['message' => ['role' => 'assistant', 'content' => '{"seo_title":"SEO Title","seo_description":"SEO description text."}']]]], 200),
        ]);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'improve',
                'content' => '<p>bad grammer hear</p>',
            ])
            ->assertOk()
            ->assertJsonPath('data.content', '<p>Improved <em>text</em>.</p>');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'seo_metadata',
                'title' => 'Some article',
                'content' => 'Body text.',
            ])
            ->assertOk()
            ->assertJsonPath('data.seo_title', 'SEO Title')
            ->assertJsonPath('data.seo_description', 'SEO description text.');
    }

    public function test_validation_rejects_invalid_operation_empty_and_oversized_input(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', ['operation' => 'bogus'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('operation');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', ['operation' => 'generate_article'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('topic');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => '',
            ])
            ->assertStatus(422);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => str_repeat('a', 20001),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('content');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => 'Text.',
                'tone' => 'shouty',
                'length' => 'epic',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['tone', 'length']);

        Http::assertNothingSent();
    }

    public function test_provider_failures_return_safe_messages_without_secrets(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);
        $payload = ['operation' => 'rewrite', 'content' => 'Some text.'];

        Http::fake([
            'ai.example.test/*' => Http::sequence()
                ->push(['error' => 'bad key'], 401)
                ->push([], 429)
                ->push([], 500),
        ]);

        $response = $this->withHeaders($headers)->postJson('/api/v1/admin/ai/generate', $payload);
        $response->assertStatus(502);
        $this->assertStringNotContainsString('test-key-should-never-leak', $response->getContent());
        $this->assertStringNotContainsString('bad key', $response->getContent());

        $this->withHeaders($headers)->postJson('/api/v1/admin/ai/generate', $payload)->assertStatus(429);

        $this->withHeaders($headers)->postJson('/api/v1/admin/ai/generate', $payload)->assertStatus(502);
    }

    public function test_malformed_and_empty_provider_responses_are_handled_safely(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        Http::fake([
            'ai.example.test/*' => Http::sequence()
                ->push(['choices' => [['message' => ['role' => 'assistant', 'content' => 'this is not json at all']]]], 200)
                ->push(['choices' => [['message' => ['role' => 'assistant', 'content' => '   ']]]], 200)
                ->push(['unexpected' => true], 200),
        ]);

        // Malformed JSON for a structured operation.
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'generate_article',
                'topic' => 'A topic',
            ])
            ->assertStatus(502)
            ->assertJsonPath('success', false);

        // Empty content from the provider.
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => 'Some text.',
            ])
            ->assertStatus(502);

        // Unexpected response shape (no choices).
        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => 'Some text.',
            ])
            ->assertStatus(502);
    }

    public function test_ai_generation_is_rate_limited_per_user(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);
        $this->fakeChatCompletion('<p>Ok.</p>');

        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->withHeaders($headers)
                ->postJson('/api/v1/admin/ai/generate', [
                    'operation' => 'rewrite',
                    'content' => 'Some text.',
                ])
                ->assertOk();
        }

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/ai/generate', [
                'operation' => 'rewrite',
                'content' => 'Some text.',
            ])
            ->assertStatus(429);
    }
}
