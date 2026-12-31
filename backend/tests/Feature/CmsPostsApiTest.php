<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Media;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsPostsApiTest extends TestCase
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
    private function postPayload(array $attributes = []): array
    {
        return array_merge([
            'title' => 'Career Advice',
            'slug' => 'career-advice',
            'excerpt' => 'Advice excerpt.',
            'body' => '<p>Advice body.</p>',
            'seo_title' => 'Advice SEO',
            'seo_description' => 'Advice description.',
        ], $attributes);
    }

    public function test_editor_creates_draft_post_with_server_side_author_and_categories(): void
    {
        $editor = $this->createUser();
        $other = $this->createUser(User::ROLE_ADMIN, 'other@example.com');
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);

        $this->withHeaders($this->bearerHeaders($editor))
            ->postJson('/api/v1/admin/posts', $this->postPayload([
                'category_ids' => [$category->id],
                'author_id' => $other->id,
                'status' => 'published',
                'published_at' => '2020-01-01 00:00:00',
            ]))
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.published_at', null)
            ->assertJsonPath('data.author_id', $editor->id)
            ->assertJsonPath('data.author.email', 'user@example.com')
            ->assertJsonPath('data.categories.0.slug', 'careers');
    }

    public function test_post_validation_unique_slug_featured_media_and_invalid_category(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/posts', $this->postPayload(['category_ids' => [99999]]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('category_ids.0');
        $this->assertDatabaseCount('posts', 0);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/posts', $this->postPayload())
            ->assertStatus(201);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/posts', $this->postPayload())
            ->assertStatus(422)
            ->assertJsonValidationErrors('slug');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/posts', $this->postPayload([
                'slug' => 'another-post',
                'featured_image_id' => 99999,
            ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('featured_image_id');
    }

    public function test_editor_can_update_post_and_sync_categories_without_changing_author(): void
    {
        $editor = $this->createUser();
        $other = $this->createUser(User::ROLE_ADMIN, 'other@example.com');
        $first = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $second = Category::create(['name' => 'Guides', 'slug' => 'guides']);
        $headers = $this->bearerHeaders($editor);

        $created = $this->withHeaders($headers)
            ->postJson('/api/v1/admin/posts', $this->postPayload(['category_ids' => [$first->id]]))
            ->assertStatus(201);
        $id = $created->json('data.id');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/posts/{$id}", $this->postPayload([
                'title' => 'Updated Advice',
                'author_id' => $other->id,
                'category_ids' => [$second->id],
            ]))
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated Advice')
            ->assertJsonPath('data.author_id', $editor->id)
            ->assertJsonPath('data.categories.0.slug', 'guides');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/posts/{$id}", $this->postPayload(['category_ids' => []]))
            ->assertOk()
            ->assertJsonPath('data.categories', []);
    }

    public function test_editor_cannot_publish_or_archive_posts(): void
    {
        $editor = $this->createUser();
        $draft = Post::create([
            'title' => 'Draft', 'slug' => 'draft', 'body' => 'Body.', 'status' => 'draft',
        ]);
        $published = Post::create([
            'title' => 'Live', 'slug' => 'live', 'body' => 'Body.',
            'status' => 'published', 'published_at' => now()->subDay(),
        ]);
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)->postJson("/api/v1/admin/posts/{$draft->id}/publish")->assertStatus(403);
        $this->withHeaders($headers)->postJson("/api/v1/admin/posts/{$published->id}/archive")->assertStatus(403);

        $this->assertSame('draft', $draft->fresh()->status);
        $this->assertSame('published', $published->fresh()->status);
    }

    public function test_admin_publish_and_archive_control_public_visibility_and_timestamp(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $post = Post::create([
            'title' => 'Advice', 'slug' => 'advice', 'body' => 'Body.', 'status' => 'draft',
        ]);
        $headers = $this->bearerHeaders($admin);

        $this->getJson('/api/v1/posts/advice')->assertStatus(404);

        $before = now();
        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/posts/{$post->id}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $publishedAt = $post->fresh()->published_at;
        $this->assertNotNull($publishedAt);
        $this->assertTrue($publishedAt->greaterThanOrEqualTo($before->copy()->startOfSecond()));
        $this->assertTrue($publishedAt->lessThanOrEqualTo(now()->addSecond()));

        $this->getJson('/api/v1/posts/advice')->assertOk();

        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/posts/{$post->id}/archive")
            ->assertOk()
            ->assertJsonPath('data.status', 'archived');

        $this->getJson('/api/v1/posts/advice')->assertStatus(404);
    }

    public function test_normal_update_cannot_change_publication_state(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $publishedAt = now()->subDays(3)->startOfSecond();
        $post = Post::create([
            'title' => 'Live', 'slug' => 'live', 'body' => 'Body.',
            'status' => 'published', 'published_at' => $publishedAt,
        ]);

        $this->withHeaders($this->bearerHeaders($admin))
            ->putJson("/api/v1/admin/posts/{$post->id}", $this->postPayload([
                'title' => 'Live Updated',
                'slug' => 'live',
                'status' => 'draft',
                'published_at' => '2020-01-01 00:00:00',
            ]))
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $this->assertTrue($post->fresh()->published_at->equalTo($publishedAt));
    }

    public function test_delete_post_removes_pivots_but_preserves_category_and_media(): void
    {
        $editor = $this->createUser();
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $media = Media::create([
            'disk' => 'public', 'path' => 'media/post.jpg', 'original_name' => 'post.jpg',
            'mime_type' => 'image/jpeg', 'size' => 100,
        ]);
        $post = Post::create([
            'title' => 'Post', 'slug' => 'post', 'body' => 'Body.',
            'featured_image_id' => $media->id, 'status' => 'draft',
        ]);
        $post->categories()->attach($category);

        $this->withHeaders($this->bearerHeaders($editor))
            ->deleteJson("/api/v1/admin/posts/{$post->id}")
            ->assertOk();

        $this->assertDatabaseMissing('posts', ['id' => $post->id]);
        $this->assertDatabaseCount('category_post', 0);
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
        $this->assertDatabaseHas('media', ['id' => $media->id]);
    }

    public function test_admin_listing_searches_filters_by_category_and_paginates_without_body(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);
        $careers = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $guides = Category::create(['name' => 'Guides', 'slug' => 'guides']);

        $make = function (string $title, string $slug, string $status, ?Category $category = null) use ($editor) {
            $post = Post::create([
                'title' => $title, 'slug' => $slug, 'body' => '<p>Body.</p>',
                'status' => $status, 'author_id' => $editor->id,
                'published_at' => $status === 'published' ? now()->subDay() : null,
            ]);

            if ($category) {
                $post->categories()->attach($category);
            }

            return $post;
        };

        $make('Career Strategy', 'career-strategy', 'published', $careers);
        $make('Career Transitions', 'career-transitions', 'draft');
        $make('Team Guides', 'team-guides', 'published', $guides);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/posts?search=Career')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.body', null);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/posts?category=careers')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.categories.0.slug', 'careers');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/posts?status=draft')
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/posts?per_page=2&page=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(1, 'data');
    }

    public function test_unauthenticated_admin_post_access_is_rejected(): void
    {
        $this->getJson('/api/v1/admin/posts')->assertStatus(401);
        $this->postJson('/api/v1/admin/posts', $this->postPayload())->assertStatus(401);
    }
}
