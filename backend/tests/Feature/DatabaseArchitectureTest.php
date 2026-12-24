<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Inquiry;
use App\Models\Media;
use App\Models\NavigationItem;
use App\Models\Page;
use App\Models\Post;
use App\Models\Service;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DatabaseArchitectureTest extends TestCase
{
    use RefreshDatabase;

    private function createUser(array $attributes = []): User
    {
        return User::create(array_merge([
            'name' => 'Test User',
            'email' => 'user@example.com',
            'password' => 'password',
        ], $attributes));
    }

    private function createMedia(User $user, array $attributes = []): Media
    {
        return Media::create(array_merge([
            'uploaded_by' => $user->id,
            'disk' => 'public',
            'path' => 'images/test.jpg',
            'original_name' => 'test.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 1234,
        ], $attributes));
    }

    public function test_user_role_defaults_to_editor_and_helpers_work(): void
    {
        $user = $this->createUser();

        $this->assertSame('editor', $user->role);
        $this->assertTrue($user->isEditor());
        $this->assertFalse($user->isAdmin());

        $user->update(['role' => 'admin']);

        $this->assertTrue($user->fresh()->isAdmin());
        $this->assertFalse($user->fresh()->isEditor());
    }

    public function test_user_relationships_are_preserved_when_user_is_deleted(): void
    {
        $user = $this->createUser();
        $media = $this->createMedia($user);
        $page = Page::create([
            'title' => 'About',
            'slug' => 'about',
            'body' => 'About Pathway.',
            'featured_image_id' => $media->id,
            'created_by' => $user->id,
        ]);
        $post = Post::create([
            'title' => 'First post',
            'slug' => 'first-post',
            'body' => 'Post body.',
            'featured_image_id' => $media->id,
            'author_id' => $user->id,
        ]);
        $inquiry = Inquiry::create([
            'name' => 'Jane',
            'email' => 'jane@example.com',
            'message' => 'Hello.',
            'handled_by' => $user->id,
        ]);

        $this->assertTrue($user->createdPages->contains($page));
        $this->assertTrue($user->authoredPosts->contains($post));
        $this->assertTrue($user->uploadedMedia->contains($media));
        $this->assertTrue($user->handledInquiries->contains($inquiry));
        $this->assertTrue($page->creator->is($user));
        $this->assertTrue($post->author->is($user));
        $this->assertTrue($inquiry->handler->is($user));
        $this->assertTrue($media->uploader->is($user));
        $this->assertTrue($media->pages->contains($page));
        $this->assertTrue($media->posts->contains($post));
        $this->assertTrue($page->featuredImage->is($media));
        $this->assertTrue($post->featuredImage->is($media));

        $user->delete();

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertNull($page->fresh()->created_by);
        $this->assertNull($post->fresh()->author_id);
        $this->assertNull($media->fresh()->uploaded_by);
        $this->assertNull($inquiry->fresh()->handled_by);
    }

    public function test_featured_media_cannot_be_deleted_while_referenced(): void
    {
        $user = $this->createUser();
        $media = $this->createMedia($user);
        Post::create([
            'title' => 'Featured',
            'slug' => 'featured',
            'body' => 'Body.',
            'featured_image_id' => $media->id,
        ]);

        $this->expectException(QueryException::class);

        $media->delete();
    }

    public function test_category_pivots_cascade_without_deleting_posts_or_services(): void
    {
        $category = Category::create(['name' => 'Careers', 'slug' => 'careers']);
        $post = Post::create(['title' => 'Post', 'slug' => 'post', 'body' => 'Body.']);
        $service = Service::create(['title' => 'Service', 'slug' => 'service', 'body' => 'Body.']);

        $post->categories()->attach($category);
        $service->categories()->attach($category);

        $this->assertTrue($post->fresh()->categories->contains($category));
        $this->assertTrue($service->fresh()->categories->contains($category));
        $this->assertTrue($category->fresh()->posts->contains($post));
        $this->assertTrue($category->fresh()->services->contains($service));

        $category->delete();

        $this->assertDatabaseCount('category_post', 0);
        $this->assertDatabaseCount('category_service', 0);
        $this->assertDatabaseHas('posts', ['id' => $post->id]);
        $this->assertDatabaseHas('services', ['id' => $service->id]);

        $otherCategory = Category::create(['name' => 'Other', 'slug' => 'other']);
        $post->categories()->attach($otherCategory);
        $post->delete();

        $this->assertDatabaseCount('category_post', 0);
        $this->assertDatabaseHas('categories', ['id' => $otherCategory->id]);
    }

    public function test_defaults_for_content_settings_and_navigation(): void
    {
        $page = Page::create(['title' => 'Page', 'slug' => 'page', 'body' => 'Body.']);
        $post = Post::create(['title' => 'Post', 'slug' => 'post', 'body' => 'Body.']);
        $service = Service::create(['title' => 'Service', 'slug' => 'service', 'body' => 'Body.']);
        $inquiry = Inquiry::create([
            'name' => 'Jane',
            'email' => 'jane@example.com',
            'message' => 'Hello.',
        ]);
        $item = NavigationItem::create([
            'label' => 'Home',
            'url' => '/',
            'location' => 'header',
        ]);
        $setting = Setting::create(['key' => 'site_name', 'value' => 'Pathway', 'group' => 'general']);

        $this->assertSame('draft', $page->fresh()->status);
        $this->assertSame('draft', $post->fresh()->status);
        $this->assertSame('new', $inquiry->fresh()->status);
        $this->assertTrue($service->fresh()->is_visible);
        $this->assertSame(0, $service->fresh()->sort_order);
        $this->assertTrue($item->fresh()->is_active);
        $this->assertFalse($item->fresh()->open_in_new_tab);
        $this->assertSame(0, $item->fresh()->sort_order);
        $this->assertSame('general', $setting->group);
    }
}
