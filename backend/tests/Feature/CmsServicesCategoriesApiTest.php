<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Media;
use App\Models\Post;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsServicesCategoriesApiTest extends TestCase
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
    private function servicePayload(array $attributes = []): array
    {
        return array_merge([
            'title' => 'Career Coaching',
            'slug' => 'career-coaching',
            'excerpt' => 'Coaching excerpt.',
            'body' => '<p>Coaching body.</p>',
            'seo_title' => 'Coaching SEO',
            'seo_description' => 'Coaching description.',
            'is_visible' => true,
            'sort_order' => 1,
        ], $attributes);
    }

    public function test_editor_creates_service_with_categories_and_visibility(): void
    {
        $editor = $this->createUser();
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);

        $this->withHeaders($this->bearerHeaders($editor))
            ->postJson('/api/v1/admin/services', $this->servicePayload([
                'is_visible' => false,
                'sort_order' => 3,
                'category_ids' => [$category->id],
            ]))
            ->assertStatus(201)
            ->assertJsonPath('data.is_visible', false)
            ->assertJsonPath('data.sort_order', 3)
            ->assertJsonPath('data.categories.0.slug', 'careers');

        $this->getJson('/api/v1/services/career-coaching')->assertStatus(404);
    }

    public function test_editor_can_update_service_visibility_sort_order_and_categories(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);
        $first = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $second = Category::create(['name' => 'Guides', 'slug' => 'guides']);

        $created = $this->withHeaders($headers)
            ->postJson('/api/v1/admin/services', $this->servicePayload(['category_ids' => [$first->id]]))
            ->assertStatus(201);
        $id = $created->json('data.id');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/services/{$id}", $this->servicePayload([
                'is_visible' => true,
                'sort_order' => 0,
                'category_ids' => [$second->id],
            ]))
            ->assertOk()
            ->assertJsonPath('data.sort_order', 0)
            ->assertJsonPath('data.categories.0.slug', 'guides');

        $this->getJson('/api/v1/services/career-coaching')->assertOk();
    }

    public function test_service_validation_and_unique_slug(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/services', $this->servicePayload(['sort_order' => -1]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('sort_order');

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/services', $this->servicePayload(['category_ids' => [99999]]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('category_ids.0');
        $this->assertDatabaseCount('services', 0);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/services', $this->servicePayload())
            ->assertStatus(201);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/services', $this->servicePayload())
            ->assertStatus(422)
            ->assertJsonValidationErrors('slug');
    }

    public function test_delete_service_removes_pivots_but_preserves_category(): void
    {
        $editor = $this->createUser();
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $service = Service::create([
            'title' => 'Service', 'slug' => 'service', 'body' => 'Body.', 'is_visible' => true,
        ]);
        $service->categories()->attach($category);

        $this->withHeaders($this->bearerHeaders($editor))
            ->deleteJson("/api/v1/admin/services/{$service->id}")
            ->assertOk();

        $this->assertDatabaseMissing('services', ['id' => $service->id]);
        $this->assertDatabaseCount('category_service', 0);
        $this->assertDatabaseHas('categories', ['id' => $category->id]);
    }

    public function test_editor_can_manage_categories(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $created = $this->withHeaders($headers)
            ->postJson('/api/v1/admin/categories', [
                'name' => 'Careers',
                'slug' => 'careers',
                'description' => 'Career topics.',
            ]);

        $created->assertStatus(201)
            ->assertJsonPath('data.slug', 'careers')
            ->assertJsonPath('data.posts_count', 0);
        $id = $created->json('data.id');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/categories')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'careers');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/categories/{$id}", [
                'name' => 'Career Advice',
                'slug' => 'careers',
                'description' => 'Updated.',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Career Advice');

        $this->withHeaders($headers)
            ->deleteJson("/api/v1/admin/categories/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('categories', ['id' => $id]);
    }

    public function test_category_slug_uniqueness_on_create_and_update(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);
        Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $other = Category::create(['name' => 'Guides', 'slug' => 'guides']);

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/categories', ['name' => 'Dup', 'slug' => 'careers'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('slug');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/categories/{$other->id}", ['name' => 'Guides', 'slug' => 'careers'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('slug');
    }

    public function test_delete_category_preserves_posts_and_removes_pivots(): void
    {
        $editor = $this->createUser();
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $post = Post::create(['title' => 'Post', 'slug' => 'post', 'body' => 'Body.', 'status' => 'draft']);
        $post->categories()->attach($category);

        $this->withHeaders($this->bearerHeaders($editor))
            ->deleteJson("/api/v1/admin/categories/{$category->id}")
            ->assertOk();

        $this->assertDatabaseHas('posts', ['id' => $post->id]);
        $this->assertDatabaseCount('category_post', 0);
    }

    public function test_category_listing_searches_by_name_and_paginates(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        Category::create(['name' => 'Career Strategy', 'slug' => 'career-strategy']);
        Category::create(['name' => 'Career Transitions', 'slug' => 'career-transitions']);
        Category::create(['name' => 'Team Coaching', 'slug' => 'team-coaching']);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/categories?search=Career')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.posts_count', 0);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/categories?search=career')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/categories?per_page=2&page=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_listing_searches_filters_by_visibility_and_paginates_without_body(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        Service::create([
            'title' => 'Career Strategy', 'slug' => 'career-strategy', 'body' => '<p>Body.</p>',
            'is_visible' => true, 'sort_order' => 2,
        ]);
        Service::create([
            'title' => 'Career Transitions', 'slug' => 'career-transitions', 'body' => '<p>Body.</p>',
            'is_visible' => false, 'sort_order' => 1,
        ]);
        Service::create([
            'title' => 'Team Coaching', 'slug' => 'team-coaching', 'body' => '<p>Body.</p>',
            'is_visible' => true, 'sort_order' => 3,
        ]);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/services?search=Career')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.body', null);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/services?visible=0')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.slug', 'career-transitions');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/services?visible=1')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/services?per_page=2&page=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(1, 'data');
    }

    public function test_editor_can_toggle_service_visibility_via_dedicated_endpoint(): void
    {
        $editor = $this->createUser();
        $service = Service::create([
            'title' => 'Coaching', 'slug' => 'coaching', 'body' => '<p>Body.</p>',
            'is_visible' => true,
        ]);
        $headers = $this->bearerHeaders($editor);

        $this->getJson('/api/v1/services/coaching')->assertOk();

        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/services/{$service->id}/visibility", ['is_visible' => false])
            ->assertOk()
            ->assertJsonPath('data.is_visible', false)
            ->assertJsonPath('data.title', 'Coaching');

        $this->getJson('/api/v1/services/coaching')->assertStatus(404);

        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/services/{$service->id}/visibility", ['is_visible' => true])
            ->assertOk()
            ->assertJsonPath('data.is_visible', true);

        $this->getJson('/api/v1/services/coaching')->assertOk();

        $this->withHeaders($headers)
            ->postJson("/api/v1/admin/services/{$service->id}/visibility", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('is_visible');

    }

    public function test_unauthenticated_service_visibility_update_is_rejected(): void
    {
        $this->postJson('/api/v1/admin/services/1/visibility', ['is_visible' => false])
            ->assertStatus(401);
    }

    public function test_update_without_featured_image_preserves_existing_reference(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);
        $media = Media::create([
            'disk' => 'public', 'path' => 'media/service.jpg', 'original_name' => 'service.jpg',
            'mime_type' => 'image/jpeg', 'size' => 100,
        ]);
        $service = Service::create([
            'title' => 'Coaching', 'slug' => 'coaching', 'body' => '<p>Body.</p>',
            'featured_image_id' => $media->id, 'is_visible' => true,
        ]);

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/services/{$service->id}", $this->servicePayload([
                'title' => 'Coaching Updated',
                'slug' => 'coaching',
            ]))
            ->assertOk()
            ->assertJsonPath('data.featured_image_id', $media->id);

        $this->assertSame($media->id, $service->fresh()->featured_image_id);
    }

    public function test_unauthenticated_admin_service_and_category_access_is_rejected(): void
    {
        $this->getJson('/api/v1/admin/services')->assertStatus(401);
        $this->getJson('/api/v1/admin/categories')->assertStatus(401);
        $this->postJson('/api/v1/admin/categories', ['name' => 'X', 'slug' => 'x'])->assertStatus(401);
    }
}
