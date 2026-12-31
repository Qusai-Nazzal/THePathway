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
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DemoSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    public function test_demo_seeder_creates_both_roles_and_realistic_content_idempotently(): void
    {
        $this->seed(DemoSeeder::class);

        $admin = User::where('email', 'admin@pathway.demo')->first();
        $editor = User::where('email', 'editor@pathway.demo')->first();

        $this->assertNotNull($admin);
        $this->assertTrue($admin->isAdmin());
        $this->assertTrue(Hash::check('demo-admin-password', $admin->password));

        $this->assertNotNull($editor);
        $this->assertTrue($editor->isEditor());
        $this->assertTrue(Hash::check('demo-editor-password', $editor->password));

        $this->assertSame(3, Category::count());
        $this->assertSame(2, Page::count());
        $this->assertSame(4, Post::count());
        $this->assertSame(3, Post::where('status', 'published')->count());
        $this->assertSame(1, Post::where('status', 'draft')->count());
        $this->assertSame(4, Service::count());
        $this->assertSame(3, Service::where('is_visible', true)->count());
        $this->assertSame(3, Inquiry::count());
        $this->assertSame(1, Inquiry::where('status', 'new')->count());
        $this->assertSame(1, Inquiry::where('status', 'in_progress')->count());
        $this->assertGreaterThanOrEqual(5, NavigationItem::count());
        $this->assertSame('Pathway', Setting::where('key', 'site_name')->value('value'));
        $this->assertNotNull(Setting::where('key', 'inquiry_notification_email')->first());

        // Featured media and category relationships are attached.
        $this->assertTrue(Post::whereNotNull('featured_image_id')->exists());
        $firstPost = Post::where('slug', 'changing-direction-without-starting-over')->first();
        $this->assertSame(2, $firstPost->categories()->count());
        $this->assertGreaterThanOrEqual(1, Media::count());

        // Running again must not duplicate or overwrite passwords.
        $adminPasswordHash = User::where('email', 'admin@pathway.demo')->value('password');
        $this->seed(DemoSeeder::class);
        $this->seed(DemoSeeder::class);

        $this->assertSame(2, User::count());
        $this->assertSame(3, Category::count());
        $this->assertSame(2, Page::count());
        $this->assertSame(4, Post::count());
        $this->assertSame(4, Service::count());
        $this->assertSame(3, Inquiry::count());
        $this->assertSame($adminPasswordHash, User::where('email', 'admin@pathway.demo')->value('password'));
    }

    public function test_demo_seeder_does_not_overwrite_existing_user_password(): void
    {
        $existing = User::create([
            'name' => 'Existing Admin',
            'email' => 'admin@pathway.demo',
            'password' => 'my-own-password',
            'role' => User::ROLE_ADMIN,
        ]);

        $this->seed(DemoSeeder::class);

        $this->assertTrue(Hash::check('my-own-password', $existing->fresh()->password));
        $this->assertFalse(Hash::check('demo-admin-password', $existing->fresh()->password));
    }
}
