<?php

namespace Tests\Feature;

use App\Models\Page;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class BackendIntegrationTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, string>
     */
    private function bearerHeaders(User $user): array
    {
        return [
            'Authorization' => 'Bearer '.$user->createToken('api')->plainTextToken,
        ];
    }

    private function createUser(string $role, string $email): User
    {
        return User::create([
            'name' => 'Test User',
            'email' => $email,
            'password' => 'password',
            'role' => $role,
        ]);
    }

    public function test_unknown_routes_and_wrong_methods_return_error_envelope(): void
    {
        $this->getJson('/api/v1/does-not-exist')
            ->assertStatus(404)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'The requested resource was not found.');

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Jane',
            'email' => 'jane@example.com',
            'password' => 'password',
        ])->assertStatus(404);

        $this->deleteJson('/api/v1/posts/career-advice')
            ->assertStatus(405)
            ->assertJsonPath('success', false);
    }

    public function test_all_dashboard_listing_endpoints_reject_unauthenticated_requests(): void
    {
        foreach ([
            '/api/v1/admin/pages',
            '/api/v1/admin/posts',
            '/api/v1/admin/services',
            '/api/v1/admin/categories',
            '/api/v1/admin/media',
            '/api/v1/admin/inquiries',
            '/api/v1/admin/settings',
            '/api/v1/admin/navigation',
            '/api/v1/users',
        ] as $endpoint) {
            $this->getJson($endpoint)
                ->assertStatus(401)
                ->assertJsonPath('success', false);
        }
    }

    public function test_editor_cannot_access_admin_only_capabilities(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $page = Page::create([
            'title' => 'Draft', 'slug' => 'draft', 'body' => 'Body.', 'status' => 'draft',
        ]);
        $post = Post::create([
            'title' => 'Live', 'slug' => 'live', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)->postJson("/api/v1/admin/pages/{$page->id}/publish")->assertStatus(403);
        $this->withHeaders($headers)->postJson("/api/v1/admin/posts/{$post->id}/archive")->assertStatus(403);
        $this->withHeaders($headers)->patchJson("/api/v1/users/{$editor->id}/role", ['role' => 'admin'])->assertStatus(403);
        $this->withHeaders($headers)->putJson('/api/v1/admin/settings', ['settings' => ['site_name' => 'Hacked']])->assertStatus(403);
        $this->withHeaders($headers)->postJson('/api/v1/admin/navigation', [
            'label' => 'X', 'url' => '/x', 'location' => 'header',
        ])->assertStatus(403);

        $this->assertSame('draft', $page->fresh()->status);
        $this->assertSame('published', $post->fresh()->status);
        $this->assertSame('editor', $editor->fresh()->role);
        $this->assertDatabaseMissing('settings', ['key' => 'site_name', 'value' => 'Hacked']);
        $this->assertDatabaseCount('navigation_items', 0);
    }

    public function test_media_to_post_publish_to_public_flow(): void
    {
        Storage::fake('public');

        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        $mediaId = $this->withHeaders($this->bearerHeaders($editor))
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->image('hero.png', 1200, 800),
                'alt_text' => 'Hero image',
            ])
            ->assertStatus(201)
            ->json('data.id');

        $categoryId = $this->withHeaders($this->bearerHeaders($editor))
            ->postJson('/api/v1/admin/categories', ['name' => 'Careers', 'slug' => 'careers'])
            ->assertStatus(201)
            ->json('data.id');

        $postId = $this->withHeaders($this->bearerHeaders($editor))
            ->postJson('/api/v1/admin/posts', [
                'title' => 'Integration Post',
                'slug' => 'integration-post',
                'body' => '<p>Body.</p>',
                'featured_image_id' => $mediaId,
                'category_ids' => [$categoryId],
            ])
            ->assertStatus(201)
            ->json('data.id');

        $this->getJson('/api/v1/posts/integration-post')->assertStatus(404);

        $this->app['auth']->forgetGuards();

        $this->withHeaders($this->bearerHeaders($admin))
            ->postJson("/api/v1/admin/posts/{$postId}/publish")
            ->assertStatus(200);

        $public = $this->getJson('/api/v1/posts/integration-post');

        $public->assertOk()
            ->assertJsonPath('data.author.name', 'Test User')
            ->assertJsonPath('data.categories.0.slug', 'careers')
            ->assertJsonPath('data.featured_image.alt_text', 'Hero image');

        $this->assertStringContainsString('/storage/media/', $public->json('data.featured_image.url'));
        $this->assertStringNotContainsString('editor@example.com', $public->getContent());
    }

    public function test_contact_submission_flows_into_dashboard_inquiry_management(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $headers = $this->bearerHeaders($editor);

        $this->postJson('/api/v1/contact', [
            'name' => 'Jane Visitor',
            'email' => 'jane@example.com',
            'subject' => 'Question',
            'message' => 'Hello from the website.',
        ])->assertStatus(201);

        $inquiryId = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries?status=new')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->json('data.0.id');

        $this->withHeaders($headers)
            ->patchJson("/api/v1/admin/inquiries/{$inquiryId}", [
                'status' => 'responded',
                'admin_notes' => 'Replied.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'responded')
            ->assertJsonPath('data.handler.email', 'editor@example.com')
            ->assertJsonPath('data.handler.id', $editor->id);
    }
}
