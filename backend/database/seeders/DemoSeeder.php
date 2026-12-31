<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Inquiry;
use App\Models\Media;
use App\Models\NavigationItem;
use App\Models\Page;
use App\Models\Post;
use App\Models\Service;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Demo environment data for local demonstration and submission review.
 *
 * Run explicitly with: php artisan db:seed --class=DemoSeeder
 *
 * Safety properties:
 * - Refuses to run outside local/testing/demo environments.
 * - Idempotent: safe to run repeatedly; upserts by natural keys.
 * - Existing users keep their passwords (credentials only apply on creation).
 * - Credentials come from DEMO_* environment variables with clearly
 *   demo-only defaults; never use these values outside a local demo.
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing', 'demo'])) {
            $this->command?->warn('DemoSeeder is disabled outside local/testing/demo environments. Skipping.');

            return;
        }

        $admin = $this->demoUser(
            env('DEMO_ADMIN_NAME', 'Demo Administrator'),
            env('DEMO_ADMIN_EMAIL', 'admin@pathway.demo'),
            env('DEMO_ADMIN_PASSWORD', 'demo-admin-password'),
            User::ROLE_ADMIN,
        );
        $editor = $this->demoUser(
            env('DEMO_EDITOR_NAME', 'Demo Editor'),
            env('DEMO_EDITOR_EMAIL', 'editor@pathway.demo'),
            env('DEMO_EDITOR_PASSWORD', 'demo-editor-password'),
            User::ROLE_EDITOR,
        );

        $careerTransitions = $this->category('Career Transitions', 'career-transitions', 'Guidance for changing direction, returning to work, or reshaping an existing career.');
        $leadership = $this->category('Leadership & Teams', 'leadership-and-teams', 'Development for managers, leaders and teams navigating growth or change.');
        $jobSearch = $this->category('Job Search Strategy', 'job-search-strategy', 'Practical approaches to searching, positioning yourself and interviewing with confidence.');

        $heroMedia = $this->demoMedia('hero-consultant.jpg', 'A professional in a blazer working on a laptop in a modern office', $editor);
        $mentorMedia = $this->demoMedia('intro-clarity.jpg', 'A woman holding her glasses while looking thoughtfully at a laptop by a window', $editor);

        $this->page($admin, [
            'title' => 'About Pathway',
            'slug' => 'about',
            'excerpt' => 'An international career development consultancy helping people make informed, confident decisions about their future.',
            'body' => '<h2>Why Pathway exists</h2><p>Pathway was created to give professionals a calm, structured space to think through important career decisions — with honest reflection, realistic options and practical next steps.</p><p>We work at a human pace: no rushed decisions, no judgement, and support that adapts as your direction evolves.</p>',
            'seo_title' => 'About Pathway | International Career Development',
            'seo_description' => 'Learn about Pathway, an international career development consultancy.',
            'status' => 'published',
            'published_at' => now()->subDays(30),
            'featured_image_id' => $heroMedia?->id,
        ]);

        $this->page($editor, [
            'title' => 'How we work with organisations',
            'slug' => 'how-we-work-with-organisations',
            'excerpt' => 'A draft page showing an unpublished example in the CMS.',
            'body' => '<p>This draft exists so the demo dashboard shows unpublished content alongside published pages.</p>',
            'status' => 'draft',
            'published_at' => null,
        ]);

        $this->post($editor, $careerTransitions, [
            'title' => 'Changing direction without starting over',
            'slug' => 'changing-direction-without-starting-over',
            'excerpt' => 'Your experience travels with you. Here is how to frame a pivot as progression, not retreat.',
            'body' => '<p>Changing direction rarely means discarding what you have built. The skills, judgement and networks you have developed are transferable — the work is learning to describe them in the language of where you are going.</p><h2>Start with an honest inventory</h2><p>List the problems you solve well, the environments where you do your best work, and the constraints you genuinely have. That inventory becomes the backbone of your next chapter.</p>',
            'seo_title' => 'Changing Direction Without Starting Over | Pathway',
            'seo_description' => 'How to change career direction while keeping the value of your existing experience.',
            'status' => 'published',
            'published_at' => now()->subDays(12),
            'featured_image_id' => $mentorMedia?->id,
        ], [$leadership]);

        $this->post($editor, $jobSearch, [
            'title' => 'Interview preparation: clarity before confidence',
            'slug' => 'interview-preparation-clarity-before-confidence',
            'excerpt' => 'Confidence in an interview usually follows clarity about your story, not the other way around.',
            'body' => '<p>Most interview anxiety is not a confidence problem — it is a clarity problem. When you can explain where you have been, what you learned, and why this role is the logical next step, composure follows naturally.</p>',
            'seo_title' => 'Interview Preparation: Clarity Before Confidence | Pathway',
            'seo_description' => 'Prepare for interviews by clarifying your career story first.',
            'status' => 'published',
            'published_at' => now()->subDays(5),
            'featured_image_id' => $heroMedia?->id,
        ]);

        $this->post($admin, $leadership, [
            'title' => 'Leading through organisational change',
            'slug' => 'leading-through-organisational-change',
            'excerpt' => 'Change lands better when people understand the why, the what, and what stays the same.',
            'body' => '<p>Teams rarely resist change itself — they resist ambiguity. Leaders who communicate early, explain the reasoning honestly, and name what is not changing give their teams solid ground to stand on.</p>',
            'status' => 'published',
            'published_at' => now()->subDays(20),
        ]);

        $this->post($editor, $careerTransitions, [
            'title' => 'Returning to work after a career break',
            'slug' => 'returning-to-work-after-a-career-break',
            'excerpt' => 'A draft article for the demo dashboard.',
            'body' => '<p>This unpublished draft demonstrates the editorial workflow: written, structured, and awaiting an administrator review before publication.</p>',
            'status' => 'draft',
            'published_at' => null,
        ]);

        $this->service($admin, [
            'title' => 'Career Coaching',
            'slug' => 'career-coaching',
            'excerpt' => 'One-to-one guidance for professionals at a decision point — clarifying direction and planning deliberate next steps.',
            'body' => '<p>Individual coaching sessions help you map where you are, weigh realistic options honestly, and turn a considered decision into a practical plan.</p>',
            'seo_title' => 'Career Coaching | Pathway',
            'seo_description' => 'One-to-one career coaching for professionals navigating change.',
            'is_visible' => true,
            'sort_order' => 1,
            'featured_image_id' => $heroMedia?->id,
        ], [$careerTransitions]);

        $this->service($admin, [
            'title' => 'Leadership Development',
            'slug' => 'leadership-development',
            'excerpt' => 'Structured development for managers stepping into broader responsibility.',
            'body' => '<p>Programmes for new and experienced leaders covering prioritisation, communication through change, and sustainable performance.</p>',
            'seo_title' => 'Leadership Development | Pathway',
            'seo_description' => 'Leadership development programmes for managers and teams.',
            'is_visible' => true,
            'sort_order' => 2,
            'featured_image_id' => $mentorMedia?->id,
        ], [$leadership]);

        $this->service($admin, [
            'title' => 'Team Workshops',
            'slug' => 'team-workshops',
            'excerpt' => 'Facilitated workshops that help teams align on direction, roles and priorities.',
            'body' => '<p>Interactive sessions that surface assumptions, clarify ownership and agree practical next steps as a team.</p>',
            'is_visible' => true,
            'sort_order' => 3,
        ], [$leadership, $jobSearch]);

        $this->service($admin, [
            'title' => 'Interview Preparation',
            'slug' => 'interview-preparation',
            'excerpt' => 'Practical preparation that builds a clear, credible interview story.',
            'body' => '<p>Sessions focused on articulating your experience, anticipating questions, and presenting your progression with calm confidence.</p>',
            'is_visible' => false,
            'sort_order' => 4,
        ], [$jobSearch]);

        foreach ([
            ['key' => 'site_name', 'value' => 'Pathway', 'group' => 'general'],
            ['key' => 'site_tagline', 'value' => 'Career development, with clarity.', 'group' => 'general'],
            ['key' => 'site_description', 'value' => 'Pathway is an international career development consultancy helping people make informed, confident decisions about their future.', 'group' => 'general'],
            ['key' => 'contact_email', 'value' => 'hello@pathway.example', 'group' => 'contact'],
            ['key' => 'contact_phone', 'value' => '+44 20 7946 0000', 'group' => 'contact'],
            ['key' => 'footer_text', 'value' => 'Pathway — international career development consultancy.', 'group' => 'footer'],
            ['key' => 'inquiry_notification_email', 'value' => 'team@pathway.example', 'group' => 'internal'],
        ] as $setting) {
            Setting::updateOrCreate(['key' => $setting['key']], $setting);
        }

        foreach ([
            ['label' => 'Home', 'url' => '/', 'location' => 'header', 'sort_order' => 0],
            ['label' => 'About', 'url' => '/about', 'location' => 'header', 'sort_order' => 1],
            ['label' => 'Services', 'url' => '/services', 'location' => 'header', 'sort_order' => 2],
            ['label' => 'Insights', 'url' => '/insights', 'location' => 'header', 'sort_order' => 3],
            ['label' => 'Contact', 'url' => '/contact', 'location' => 'header', 'sort_order' => 4],
            ['label' => 'Privacy', 'url' => '/privacy', 'location' => 'footer', 'sort_order' => 0],
            ['label' => 'Terms', 'url' => '/terms', 'location' => 'footer', 'sort_order' => 1],
        ] as $item) {
            NavigationItem::updateOrCreate(
                ['location' => $item['location'], 'label' => $item['label']],
                $item + ['is_active' => true, 'open_in_new_tab' => false],
            );
        }

        $this->inquiry([
            'name' => 'Sarah Mitchell',
            'email' => 'sarah.mitchell@example.com',
            'phone' => '+44 20 7946 0101',
            'subject' => 'Career coaching enquiry',
            'message' => 'Hello, I am considering a move from operations into programme management and would like to understand how your coaching could help me plan the transition.',
            'status' => 'new',
        ]);
        $this->inquiry([
            'name' => 'David Okafor',
            'email' => 'david.okafor@example.com',
            'subject' => 'Team workshop for twelve managers',
            'message' => 'We are restructuring our regional teams and would like a facilitated workshop on priorities and roles. Please let me know what you would need from us.',
            'status' => 'in_progress',
            'handled_by' => $admin->id,
            'handled_at' => now()->subDays(2),
            'admin_notes' => 'Replied with workshop formats and asked about preferred dates.',
        ]);
        $this->inquiry([
            'name' => 'Elena Petrova',
            'email' => 'elena.petrova@example.com',
            'phone' => '+48 22 123 4567',
            'subject' => 'Interview preparation',
            'message' => 'I have an interview next month for a senior analyst role and would value support preparing my examples and questions.',
            'status' => 'responded',
            'handled_by' => $editor->id,
            'handled_at' => now()->subDays(5),
            'admin_notes' => 'Sent preparation approach and proposed two session times.',
        ]);

        $this->command?->info('Demo data seeded. Admin: '.env('DEMO_ADMIN_EMAIL', 'admin@pathway.demo').' · Editor: '.env('DEMO_EDITOR_EMAIL', 'editor@pathway.demo'));
    }

    private function demoUser(string $name, string $email, string $password, string $role): User
    {
        // firstOrCreate never overwrites an existing account's password.
        $user = User::firstOrCreate(
            ['email' => $email],
            ['name' => $name, 'password' => $password, 'role' => $role],
        );

        if ($user->name !== $name || $user->role !== $role) {
            $user->update(['name' => $name, 'role' => $role]);
        }

        return $user;
    }

    private function category(string $name, string $slug, string $description): Category
    {
        return Category::updateOrCreate(
            ['slug' => $slug],
            ['name' => $name, 'description' => $description],
        );
    }

    private function demoMedia(string $filename, string $altText, User $uploader): ?Media
    {
        $source = base_path('../frontend/public/images/'.$filename);

        if (! is_file($source)) {
            return null;
        }

        $path = 'media/demo/'.$filename;
        $contents = file_get_contents($source);

        if ($contents === false) {
            return null;
        }

        Storage::disk('public')->put($path, $contents);
        $dimensions = @getimagesize($source) ?: [null, null];

        return Media::updateOrCreate(
            ['disk' => 'public', 'path' => $path],
            [
                'uploaded_by' => $uploader->id,
                'original_name' => $filename,
                'mime_type' => 'image/jpeg',
                'size' => strlen($contents),
                'alt_text' => $altText,
                'width' => $dimensions[0] ?: null,
                'height' => $dimensions[1] ?: null,
            ],
        );
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function page(User $creator, array $attributes): Page
    {
        return Page::updateOrCreate(
            ['slug' => $attributes['slug']],
            $attributes + ['created_by' => $creator->id],
        );
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<int, Category>  $categories
     */
    private function post(User $author, Category $primary, array $attributes, array $categories = []): Post
    {
        $post = Post::updateOrCreate(
            ['slug' => $attributes['slug']],
            $attributes + ['author_id' => $author->id],
        );

        $ids = array_map(fn (Category $category): int => $category->id, [$primary, ...$categories]);
        $post->categories()->sync(array_values(array_unique($ids)));

        return $post;
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @param  array<int, Category>  $categories
     */
    private function service(User $creator, array $attributes, array $categories = []): Service
    {
        $service = Service::updateOrCreate(['slug' => $attributes['slug']], $attributes);
        $service->categories()->sync(array_map(fn (Category $category): int => $category->id, $categories));

        return $service;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function inquiry(array $attributes): Inquiry
    {
        return Inquiry::firstOrCreate(
            ['email' => $attributes['email'], 'subject' => $attributes['subject']],
            $attributes,
        );
    }
}
