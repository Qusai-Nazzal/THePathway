<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Media;
use App\Models\Page;
use App\Models\Post;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicContentApiTest extends TestCase
{
    use RefreshDatabase;

    private function createMedia(array $attributes = []): Media
    {
        return Media::create(array_merge([
            'disk' => 'public',
            'path' => 'images/featured.jpg',
            'original_name' => 'featured.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 2048,
            'alt_text' => 'Featured image alt text',
            'width' => 1200,
            'height' => 800,
        ], $attributes));
    }

    private function createPage(array $attributes = []): Page
    {
        return Page::create(array_merge([
            'title' => 'About Pathway',
            'slug' => 'about',
            'excerpt' => 'About excerpt.',
            'body' => '<p>About body.</p>',
            'seo_title' => 'About SEO title',
            'seo_description' => 'About SEO description.',
            'status' => 'published',
            'published_at' => now()->subDay(),
        ], $attributes));
    }

    private function createPost(array $attributes = []): Post
    {
        return Post::create(array_merge([
            'title' => 'Career Advice',
            'slug' => 'career-advice',
            'excerpt' => 'Advice excerpt.',
            'body' => '<p>Advice body.</p>',
            'seo_title' => 'Advice SEO title',
            'seo_description' => 'Advice SEO description.',
            'status' => 'published',
            'published_at' => now()->subDay(),
        ], $attributes));
    }

    private function createService(array $attributes = []): Service
    {
        return Service::create(array_merge([
            'title' => 'Career Coaching',
            'slug' => 'career-coaching',
            'excerpt' => 'Coaching excerpt.',
            'body' => '<p>Coaching body.</p>',
            'seo_title' => 'Coaching SEO title',
            'seo_description' => 'Coaching SEO description.',
            'is_visible' => true,
            'sort_order' => 0,
        ], $attributes));
    }

    public function test_published_page_is_returned_with_safe_featured_media(): void
    {
        $media = $this->createMedia();
        $this->createPage(['featured_image_id' => $media->id]);

        $response = $this->getJson('/api/v1/pages/about');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.title', 'About Pathway')
            ->assertJsonPath('data.slug', 'about')
            ->assertJsonPath('data.excerpt', 'About excerpt.')
            ->assertJsonPath('data.body', '<p>About body.</p>')
            ->assertJsonPath('data.seo_title', 'About SEO title')
            ->assertJsonPath('data.seo_description', 'About SEO description.')
            ->assertJsonPath('data.featured_image.alt_text', 'Featured image alt text')
            ->assertJsonPath('data.featured_image.mime_type', 'image/jpeg')
            ->assertJsonPath('data.featured_image.width', 1200)
            ->assertJsonPath('data.featured_image.height', 800);

        $this->assertNotNull($response->json('data.published_at'));
        $this->assertStringContainsString('/storage/images/featured.jpg', $response->json('data.featured_image.url'));
        $this->assertEqualsCanonicalizing(
            ['url', 'alt_text', 'mime_type', 'width', 'height'],
            array_keys($response->json('data.featured_image'))
        );
        $this->assertStringNotContainsString('"disk"', $response->getContent());
    }

    public function test_published_page_without_publication_date_is_returned(): void
    {
        $this->createPage(['published_at' => null]);

        $this->getJson('/api/v1/pages/about')
            ->assertOk()
            ->assertJsonPath('data.slug', 'about');
    }

    public function test_draft_page_is_hidden(): void
    {
        $this->createPage(['status' => 'draft', 'published_at' => null]);

        $this->getJson('/api/v1/pages/about')
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_archived_page_is_hidden(): void
    {
        $this->createPage(['status' => 'archived']);

        $this->getJson('/api/v1/pages/about')
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_future_publication_page_is_hidden(): void
    {
        $this->createPage(['published_at' => now()->addDay()]);

        $this->getJson('/api/v1/pages/about')
            ->assertStatus(404)
            ->assertJsonPath('success', false);
    }

    public function test_missing_page_slug_returns_not_found(): void
    {
        $this->getJson('/api/v1/pages/does-not-exist')
            ->assertStatus(404)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'The requested resource was not found.');
    }

    public function test_only_visible_services_are_returned_in_sort_order_with_categories(): void
    {
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $second = $this->createService(['title' => 'Second', 'slug' => 'second', 'sort_order' => 2]);
        $first = $this->createService(['title' => 'First', 'slug' => 'first', 'sort_order' => 1]);
        $this->createService(['title' => 'Hidden', 'slug' => 'hidden', 'is_visible' => false, 'sort_order' => 0]);
        $first->categories()->attach($category);

        $response = $this->getJson('/api/v1/services');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.slug', 'first')
            ->assertJsonPath('data.1.slug', 'second')
            ->assertJsonPath('data.0.categories.0.slug', 'careers')
            ->assertJsonPath('data.1.featured_image', null)
            ->assertJsonMissingPath('data.2');
    }

    public function test_visible_service_detail_is_returned_with_featured_media_and_categories(): void
    {
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $media = $this->createMedia();
        $service = $this->createService(['featured_image_id' => $media->id]);
        $service->categories()->attach($category);

        $response = $this->getJson('/api/v1/services/career-coaching');

        $response->assertOk()
            ->assertJsonPath('data.title', 'Career Coaching')
            ->assertJsonPath('data.seo_title', 'Coaching SEO title')
            ->assertJsonPath('data.categories.0.name', 'Careers')
            ->assertJsonPath('data.featured_image.alt_text', 'Featured image alt text');

        $this->assertStringContainsString('/storage/images/featured.jpg', $response->json('data.featured_image.url'));
        $this->assertStringNotContainsString('"disk"', $response->getContent());
        $this->assertStringNotContainsString('is_visible', $response->getContent());
    }

    public function test_hidden_and_missing_services_return_not_found(): void
    {
        $this->createService(['is_visible' => false]);

        $this->getJson('/api/v1/services/career-coaching')->assertStatus(404);
        $this->getJson('/api/v1/services/does-not-exist')->assertStatus(404);
    }

    public function test_published_post_detail_includes_safe_author_categories_and_media(): void
    {
        $author = User::create([
            'name' => 'Jane Author',
            'email' => 'jane@example.com',
            'password' => 'password',
            'role' => 'editor',
        ]);
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $media = $this->createMedia();
        $post = $this->createPost([
            'author_id' => $author->id,
            'featured_image_id' => $media->id,
        ]);
        $post->categories()->attach($category);

        $response = $this->getJson('/api/v1/posts/career-advice');

        $response->assertOk()
            ->assertJsonPath('data.title', 'Career Advice')
            ->assertJsonPath('data.seo_description', 'Advice SEO description.')
            ->assertJsonPath('data.author.name', 'Jane Author')
            ->assertJsonPath('data.categories.0.slug', 'careers')
            ->assertJsonPath('data.featured_image.mime_type', 'image/jpeg');

        $this->assertSame(['name'], array_keys($response->json('data.author')));
        $this->assertStringNotContainsString('jane@example.com', $response->getContent());
        $this->assertStringNotContainsString($author->password, $response->getContent());
    }

    public function test_post_without_author_or_media_returns_null_fields(): void
    {
        $this->createPost();

        $this->getJson('/api/v1/posts/career-advice')
            ->assertOk()
            ->assertJsonPath('data.author', null)
            ->assertJsonPath('data.featured_image', null)
            ->assertJsonPath('data.categories', []);
    }

    public function test_post_listing_excludes_unpublished_and_sorts_newest_first(): void
    {
        $this->createPost(['title' => 'Older', 'slug' => 'older', 'published_at' => now()->subDays(10)]);
        $this->createPost(['title' => 'Newer', 'slug' => 'newer', 'published_at' => now()->subDay()]);
        $this->createPost(['title' => 'Draft', 'slug' => 'draft', 'status' => 'draft', 'published_at' => null]);
        $this->createPost(['title' => 'Archived', 'slug' => 'archived', 'status' => 'archived']);
        $this->createPost(['title' => 'Future', 'slug' => 'future', 'published_at' => now()->addDay()]);

        $this->getJson('/api/v1/posts')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.slug', 'newer')
            ->assertJsonPath('data.1.slug', 'older')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonMissingPath('data.2');
    }

    public function test_draft_archived_future_and_missing_posts_return_not_found(): void
    {
        $this->createPost(['slug' => 'draft', 'status' => 'draft', 'published_at' => null]);
        $this->createPost(['slug' => 'archived', 'status' => 'archived']);
        $this->createPost(['slug' => 'future', 'published_at' => now()->addWeek()]);

        foreach (['draft', 'archived', 'future', 'does-not-exist'] as $slug) {
            $this->getJson("/api/v1/posts/{$slug}")
                ->assertStatus(404)
                ->assertJsonPath('success', false);
        }
    }

    public function test_post_listing_paginates_with_default_page_size(): void
    {
        for ($i = 0; $i < 20; $i++) {
            $this->createPost([
                'title' => "Post {$i}",
                'slug' => "post-{$i}",
                'published_at' => now()->subDays($i),
            ]);
        }

        $this->getJson('/api/v1/posts')
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 15)
            ->assertJsonPath('meta.total', 20)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson('/api/v1/posts?page=2')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('meta.current_page', 2);
    }

    public function test_post_listing_maximum_page_size_is_enforced(): void
    {
        $this->createPost();

        $this->getJson('/api/v1/posts?per_page=100')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 50);
    }

    public function test_post_listing_rejects_invalid_pagination_parameters(): void
    {
        $this->getJson('/api/v1/posts?per_page=0')
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors('per_page');

        $this->getJson('/api/v1/posts?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_post_listing_supports_category_filtering_by_slug(): void
    {
        $careers = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $guides = Category::create(['name' => 'Guides', 'slug' => 'guides']);
        $inCareers = $this->createPost(['title' => 'In Careers', 'slug' => 'in-careers']);
        $inGuides = $this->createPost(['title' => 'In Guides', 'slug' => 'in-guides']);
        $inCareers->categories()->attach($careers);
        $inGuides->categories()->attach($guides);

        $this->getJson('/api/v1/posts?category=careers')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'in-careers')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonMissingPath('data.1');
    }

    public function test_post_listing_supports_title_search(): void
    {
        $this->createPost(['title' => 'Career Advice', 'slug' => 'career-advice']);
        $this->createPost(['title' => 'CV Tips', 'slug' => 'cv-tips']);

        $this->getJson('/api/v1/posts?search=career')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'career-advice')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_public_endpoints_do_not_require_authentication(): void
    {
        $this->createPage();
        $this->createService();
        $this->createPost();

        $this->getJson('/api/v1/pages/about')->assertOk();
        $this->getJson('/api/v1/services')->assertOk();
        $this->getJson('/api/v1/services/career-coaching')->assertOk();
        $this->getJson('/api/v1/posts')->assertOk();
        $this->getJson('/api/v1/posts/career-advice')->assertOk();
    }
}
