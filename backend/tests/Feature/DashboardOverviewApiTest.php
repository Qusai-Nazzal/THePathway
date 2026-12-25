<?php

namespace Tests\Feature;

use App\Models\Inquiry;
use App\Models\Page;
use App\Models\Post;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardOverviewApiTest extends TestCase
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

    private function createUser(string $role = User::ROLE_EDITOR, string $email = 'user@example.com'): User
    {
        return User::create([
            'name' => 'Test User',
            'email' => $email,
            'password' => 'password',
            'role' => $role,
        ]);
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $this->getJson('/api/v1/dashboard/overview')
            ->assertStatus(401)
            ->assertJsonPath('success', false);
    }

    public function test_editor_can_retrieve_overview_statistics(): void
    {
        $editor = $this->createUser();

        Page::create([
            'title' => 'Draft Page', 'slug' => 'draft-page', 'body' => 'Body.',
            'status' => 'draft', 'created_by' => $editor->id,
        ]);
        Page::create([
            'title' => 'Live Page', 'slug' => 'live-page', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(), 'created_by' => $editor->id,
        ]);

        Post::create([
            'title' => 'Draft Post', 'slug' => 'draft-post', 'body' => 'Body.',
            'status' => 'draft', 'author_id' => $editor->id,
        ]);
        Post::create([
            'title' => 'Live Post', 'slug' => 'live-post', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(), 'author_id' => $editor->id,
        ]);

        Service::create([
            'title' => 'Visible Service', 'slug' => 'visible-service', 'body' => 'Body.',
            'is_visible' => true,
        ]);
        Service::create([
            'title' => 'Hidden Service', 'slug' => 'hidden-service', 'body' => 'Body.',
            'is_visible' => false,
        ]);

        Inquiry::create([
            'name' => 'Jane', 'email' => 'jane@example.com', 'message' => 'Hello.',
            'status' => 'new',
        ]);
        Inquiry::create([
            'name' => 'John', 'email' => 'john@example.com', 'message' => 'Hi.',
            'status' => 'responded',
        ]);

        $response = $this->withHeaders($this->bearerHeaders($editor))
            ->getJson('/api/v1/dashboard/overview');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.content.pages.total', 2)
            ->assertJsonPath('data.content.pages.published', 1)
            ->assertJsonPath('data.content.pages.draft', 1)
            ->assertJsonPath('data.content.posts.total', 2)
            ->assertJsonPath('data.content.posts.published', 1)
            ->assertJsonPath('data.content.posts.draft', 1)
            ->assertJsonPath('data.content.services.total', 2)
            ->assertJsonPath('data.content.services.visible', 1)
            ->assertJsonPath('data.inquiries.new', 1)
            ->assertJsonCount(4, 'data.recent_content');
    }

    public function test_admin_receives_same_overview_statistics(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        Page::create([
            'title' => 'Page', 'slug' => 'page', 'body' => 'Body.', 'status' => 'published',
            'published_at' => now()->subDay(),
        ]);
        Inquiry::create([
            'name' => 'Jane', 'email' => 'jane@example.com', 'message' => 'Hello.', 'status' => 'new',
        ]);

        $response = $this->withHeaders($this->bearerHeaders($admin))
            ->getJson('/api/v1/dashboard/overview');

        $response->assertOk()
            ->assertJsonPath('data.content.pages.total', 1)
            ->assertJsonPath('data.content.pages.published', 1)
            ->assertJsonPath('data.content.pages.draft', 0)
            ->assertJsonPath('data.inquiries.new', 1);
    }

    public function test_recent_content_is_ordered_by_most_recently_updated(): void
    {
        $editor = $this->createUser();

        $older = Page::create([
            'title' => 'Older Page', 'slug' => 'older-page', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);
        $newer = Post::create([
            'title' => 'Newer Post', 'slug' => 'newer-post', 'body' => 'Body.',
            'status' => 'draft', 'author_id' => $editor->id,
        ]);

        // Force distinct update times via the query builder so auto timestamps
        // do not override them.
        Page::where('id', $older->id)->update(['updated_at' => now()->subDays(2)]);
        Post::where('id', $newer->id)->update(['updated_at' => now()]);

        $response = $this->withHeaders($this->bearerHeaders($editor))
            ->getJson('/api/v1/dashboard/overview');

        $response->assertOk();

        $recent = $response->json('data.recent_content');

        $this->assertSame('post', $recent[0]['type']);
        $this->assertSame('Newer Post', $recent[0]['title']);
        $this->assertSame('page', $recent[1]['type']);
        $this->assertSame('Older Page', $recent[1]['title']);
        $this->assertArrayHasKey('status', $recent[0]);
        $this->assertArrayHasKey('updated_at', $recent[0]);
        // Restricted fields are not exposed.
        $this->assertArrayNotHasKey('body', $recent[0]);
        $this->assertArrayNotHasKey('author_id', $recent[0]);
        $this->assertArrayNotHasKey('created_by', $recent[0]);
    }

    public function test_overview_does_not_leak_restricted_user_or_inquiry_details(): void
    {
        $editor = $this->createUser();

        User::create([
            'name' => 'Other', 'email' => 'other@example.com', 'password' => 'password',
            'role' => User::ROLE_ADMIN,
        ]);
        Inquiry::create([
            'name' => 'Secret', 'email' => 'secret@example.com', 'message' => 'Confidential.',
            'status' => 'new',
        ]);

        $response = $this->withHeaders($this->bearerHeaders($editor))
            ->getJson('/api/v1/dashboard/overview');

        $response->assertOk();

        $content = $response->json('data');

        $this->assertArrayNotHasKey('users', $content);
        $this->assertArrayNotHasKey('inquiry_details', $content);
        $this->assertArrayNotHasKey('recent_inquiries', $content);
        $this->assertSame(1, $content['inquiries']['new']);
    }

    public function test_empty_database_returns_zero_counts(): void
    {
        $editor = $this->createUser();

        $response = $this->withHeaders($this->bearerHeaders($editor))
            ->getJson('/api/v1/dashboard/overview');

        $response->assertOk()
            ->assertJsonPath('data.content.pages.total', 0)
            ->assertJsonPath('data.content.pages.published', 0)
            ->assertJsonPath('data.content.pages.draft', 0)
            ->assertJsonPath('data.content.posts.total', 0)
            ->assertJsonPath('data.content.posts.published', 0)
            ->assertJsonPath('data.content.posts.draft', 0)
            ->assertJsonPath('data.content.services.total', 0)
            ->assertJsonPath('data.content.services.visible', 0)
            ->assertJsonPath('data.inquiries.new', 0)
            ->assertJsonPath('data.recent_content', []);
    }
}
