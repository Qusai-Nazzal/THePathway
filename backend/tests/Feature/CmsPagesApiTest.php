<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\Page;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsPagesApiTest extends TestCase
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

    /**
     * @return array<string, mixed>
     */
    private function pagePayload(array $attributes = []): array
    {
        return array_merge([
            'title' => 'About Pathway',
            'slug' => 'about',
            'excerpt' => 'About excerpt.',
            'body' => '<p>About body.</p>',
            'seo_title' => 'About SEO',
            'seo_description' => 'About description.',
        ], $attributes);
    }

    public function test_editor_creates_draft_page_and_client_cannot_control_status_or_creator(): void
    {
        $editor = $this->createUser();
        $other = $this->createUser(User::ROLE_ADMIN, 'other@example.com');

        $this->withHeaders($this->bearerHeaders($editor))
            ->postJson('/api/v1/admin/pages', $this->pagePayload([
                'status' => 'published',
                'published_at' => '2020-01-01 00:00:00',
                'created_by' => $other->id,
            ]))
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.published_at', null)
            ->assertJsonPath('data.created_by', $editor->id);

        $this->assertDatabaseHas('pages', [
            'slug' => 'about',
            'status' => 'draft',
            'published_at' => null,
            'created_by' => $editor->id,
        ]);
    }

    public function test_page_validation_unique_slug_and_featured_media_reference(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/pages', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'slug', 'body']);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/pages', $this->pagePayload())
            ->assertStatus(201);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/pages', $this->pagePayload())
            ->assertStatus(422)
            ->assertJsonValidationErrors('slug');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/pages', $this->pagePayload([
                'slug' => 'another-page',
                'featured_image_id' => 99999,
            ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('featured_image_id');
    }

    public function test_editor_can_update_page_without_changing_creator_or_status(): void
    {
        $editor = $this->createUser();
        $other = $this->createUser(User::ROLE_ADMIN, 'other@example.com');
        $headers = $this->bearerHeaders($editor);

        $created = $this->withHeaders($headers)->postJson('/api/v1/admin/pages', $this->pagePayload())->assertStatus(201);
        $id = $created->json('data.id');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/pages/{$id}", $this->pagePayload([
                'title' => 'Updated About',
                'status' => 'published',
                'published_at' => '2020-01-01 00:00:00',
                'created_by' => $other->id,
            ]))
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated About')
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.published_at', null)
            ->assertJsonPath('data.created_by', $editor->id);
    }

    public function test_editor_cannot_publish_or_archive_pages(): void
    {
        $editor = $this->createUser();
        $draft = Page::create([
            'title' => 'Draft', 'slug' => 'draft', 'body' => 'Body.',
            'status' => 'draft', 'created_by' => $editor->id,
        ]);
        $published = Page::create([
            'title' => 'Live', 'slug' => 'live', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/pages/{$draft->id}/publish")
            ->assertStatus(403);

        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/pages/{$published->id}/archive")
            ->assertStatus(403);

        $this->assertSame('draft', $draft->fresh()->status);
        $this->assertSame('published', $published->fresh()->status);
    }

    public function test_admin_publish_sets_server_side_timestamp_and_makes_page_public(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $page = Page::create([
            'title' => 'About', 'slug' => 'about', 'body' => 'Body.', 'status' => 'draft',
        ]);

        $this->getJson('/api/v1/pages/about')->assertStatus(404);

        $before = now();
        $this->withHeaders($this->bearerHeaders($admin))
            ->postJson("/api/v1/admin/pages/{$page->id}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $fresh = $page->fresh();
        $this->assertNotNull($fresh->published_at);
        $this->assertTrue($fresh->published_at->greaterThanOrEqualTo($before->copy()->startOfSecond()));
        $this->assertTrue($fresh->published_at->lessThanOrEqualTo(now()->addSecond()));

        $this->getJson('/api/v1/pages/about')->assertOk();
    }

    public function test_admin_archive_hides_page_publicly(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $page = Page::create([
            'title' => 'About', 'slug' => 'about', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);

        $this->getJson('/api/v1/pages/about')->assertOk();

        $this->withHeaders($this->bearerHeaders($admin))
            ->postJson("/api/v1/admin/pages/{$page->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.status', 'archived');

        $this->getJson('/api/v1/pages/about')->assertStatus(404);
    }

    public function test_admin_listing_filters_by_status_and_delete_preserves_media(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);
        $media = Media::create([
            'disk' => 'public', 'path' => 'media/page.jpg', 'original_name' => 'page.jpg',
            'mime_type' => 'image/jpeg', 'size' => 100,
        ]);
        $page = Page::create([
            'title' => 'Draft', 'slug' => 'draft', 'body' => 'Body.',
            'featured_image_id' => $media->id, 'status' => 'draft',
        ]);
        Page::create([
            'title' => 'Live', 'slug' => 'live', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/pages?status=draft')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'draft')
            ->assertJsonPath('data.0.body', null)
            ->assertJsonPath('meta.total', 1);

        $this->withHeaders($headers)
            ->deleteJson("/api/v1/admin/pages/{$page->id}")
            ->assertOk();

        $this->assertDatabaseMissing('pages', ['id' => $page->id]);
        $this->assertDatabaseHas('media', ['id' => $media->id]);
    }

    public function test_admin_listing_searches_by_title_and_paginates(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        Page::create([
            'title' => 'Career Strategy Guide', 'slug' => 'career-strategy', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);
        Page::create([
            'title' => 'Team Coaching Overview', 'slug' => 'team-coaching', 'body' => 'Body.',
            'status' => 'draft',
        ]);
        Page::create([
            'title' => 'Career Transitions', 'slug' => 'career-transitions', 'body' => 'Body.',
            'status' => 'draft',
        ]);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/pages?search=Career')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonCount(2, 'data');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/pages?search=career')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/pages?search=nonexistent-title')
            ->assertOk()
            ->assertJsonPath('meta.total', 0)
            ->assertJsonCount(0, 'data');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/pages?per_page=2&page=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(1, 'data');
    }

    public function test_unauthenticated_admin_page_access_is_rejected(): void
    {
        $this->getJson('/api/v1/admin/pages')->assertStatus(401);
        $this->postJson('/api/v1/admin/pages', $this->pagePayload())->assertStatus(401);
    }
}
