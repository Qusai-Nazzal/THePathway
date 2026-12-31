<?php

namespace Tests\Feature;

use App\Models\NavigationItem;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SettingsNavigationApiTest extends TestCase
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

    public function test_admin_can_manage_settings_and_public_endpoint_exposes_only_public_keys(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->putJson('/api/v1/admin/settings', [
                'settings' => [
                    'site_name' => 'Pathway',
                    'contact_email' => 'hello@example.com',
                    'inquiry_notification_email' => 'internal@example.com',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('settings', ['key' => 'site_name', 'value' => 'Pathway', 'group' => 'general']);
        $this->assertDatabaseHas('settings', ['key' => 'inquiry_notification_email', 'value' => 'internal@example.com', 'group' => 'internal']);

        $indexResponse = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/settings')
            ->assertOk();

        $keys = collect($indexResponse->json('data'))->pluck('key')->all();
        $this->assertContains('site_name', $keys);
        $this->assertContains('inquiry_notification_email', $keys);

        $public = $this->getJson('/api/v1/settings/public');

        $public->assertOk()
            ->assertJsonPath('data.site_name', 'Pathway')
            ->assertJsonPath('data.contact_email', 'hello@example.com')
            ->assertJsonMissingPath('data.inquiry_notification_email');

        $this->assertStringNotContainsString('inquiry_notification_email', $public->getContent());
        $this->assertStringNotContainsString('internal@example.com', $public->getContent());
    }

    public function test_settings_update_validates_unknown_keys_and_value_formats(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->putJson('/api/v1/admin/settings', ['settings' => ['not_approved' => 'x']])
            ->assertStatus(422)
            ->assertJsonValidationErrors('settings.not_approved');

        $this->withHeaders($headers)
            ->putJson('/api/v1/admin/settings', ['settings' => ['contact_email' => 'not-an-email']])
            ->assertStatus(422)
            ->assertJsonValidationErrors('settings.contact_email');

        $this->assertDatabaseCount('settings', 0);
    }

    public function test_editor_cannot_manage_settings_or_navigation(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)->getJson('/api/v1/admin/settings')->assertStatus(403);
        $this->withHeaders($headers)->putJson('/api/v1/admin/settings', ['settings' => ['site_name' => 'X']])->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/v1/admin/navigation')->assertStatus(403);
        $this->withHeaders($headers)->postJson('/api/v1/admin/navigation', [
            'label' => 'Home', 'url' => '/', 'location' => 'header',
        ])->assertStatus(403);

    }

    public function test_admin_navigation_listing_filters_by_location(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        foreach ([
            ['label' => 'Home', 'url' => '/', 'location' => 'header'],
            ['label' => 'Privacy', 'url' => '/privacy', 'location' => 'footer'],
            ['label' => 'Terms', 'url' => '/terms', 'location' => 'footer'],
        ] as $payload) {
            $this->withHeaders($headers)->postJson('/api/v1/admin/navigation', $payload)->assertStatus(201);
        }

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/navigation?location=footer')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.label', 'Privacy');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/navigation')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/navigation?location=sidebar')
            ->assertStatus(422);
    }

    public function test_settings_and_navigation_management_require_authentication(): void
    {
        $this->getJson('/api/v1/admin/settings')->assertStatus(401);
        $this->getJson('/api/v1/admin/navigation')->assertStatus(401);
    }

    public function test_admin_navigation_crud(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $created = $this->withHeaders($headers)
            ->postJson('/api/v1/admin/navigation', [
                'label' => 'Home',
                'url' => '/',
                'location' => 'header',
                'sort_order' => 2,
                'is_active' => true,
                'open_in_new_tab' => false,
            ]);

        $created->assertStatus(201)
            ->assertJsonPath('data.label', 'Home')
            ->assertJsonPath('data.is_active', true);

        $id = $created->json('data.id');

        $this->withHeaders($headers)
            ->putJson("/api/v1/admin/navigation/{$id}", [
                'label' => 'Homepage',
                'url' => 'https://example.com/home',
                'location' => 'footer',
                'sort_order' => 5,
                'is_active' => false,
                'open_in_new_tab' => true,
            ])
            ->assertOk()
            ->assertJsonPath('data.label', 'Homepage')
            ->assertJsonPath('data.location', 'footer')
            ->assertJsonPath('data.open_in_new_tab', true);

        $this->withHeaders($headers)
            ->deleteJson("/api/v1/admin/navigation/{$id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('navigation_items', ['id' => $id]);
    }

    public function test_public_navigation_returns_only_active_items_sorted_without_internal_fields(): void
    {
        NavigationItem::create(['label' => 'Second', 'url' => '/second', 'location' => 'header', 'sort_order' => 2, 'is_active' => true]);
        NavigationItem::create(['label' => 'First', 'url' => '/first', 'location' => 'footer', 'sort_order' => 1, 'is_active' => true, 'open_in_new_tab' => true]);
        NavigationItem::create(['label' => 'Inactive', 'url' => '/inactive', 'location' => 'header', 'sort_order' => 0, 'is_active' => false]);

        $response = $this->getJson('/api/v1/navigation');

        $response->assertOk()
            ->assertJsonPath('data.0.label', 'First')
            ->assertJsonPath('data.0.url', '/first')
            ->assertJsonPath('data.0.open_in_new_tab', true)
            ->assertJsonPath('data.1.label', 'Second')
            ->assertJsonMissingPath('data.2');

        $this->assertArrayNotHasKey('id', $response->json('data.0'));
        $this->assertArrayNotHasKey('is_active', $response->json('data.0'));
        $this->assertEqualsCanonicalizing(
            ['label', 'url', 'location', 'open_in_new_tab'],
            array_keys($response->json('data.0'))
        );

        $this->getJson('/api/v1/navigation?location=header')
            ->assertOk()
            ->assertJsonPath('data.0.label', 'Second')
            ->assertJsonMissingPath('data.1');

        $this->getJson('/api/v1/navigation?location=sidebar')->assertStatus(422);
    }

    public function test_navigation_validation_rejects_unsafe_urls_and_invalid_locations(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        foreach (['javascript:alert(1)', '//evil.example/path', 'ftp://example.com/file', 'http://'] as $unsafeUrl) {
            $this->withHeaders($headers)
                ->postJson('/api/v1/admin/navigation', [
                    'label' => 'Bad',
                    'url' => $unsafeUrl,
                    'location' => 'header',
                ])
                ->assertStatus(422)
                ->assertJsonValidationErrors('url');
        }

        $this->withHeaders($headers)
            ->postJson('/api/v1/admin/navigation', [
                'label' => 'Bad',
                'url' => '/ok',
                'location' => 'sidebar',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('location');

        $this->assertDatabaseCount('navigation_items', 0);
    }

    public function test_missing_navigation_item_returns_not_found(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->putJson('/api/v1/admin/navigation/99999', [
                'label' => 'Home', 'url' => '/', 'location' => 'header',
            ])
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        $this->withHeaders($headers)
            ->deleteJson('/api/v1/admin/navigation/99999')
            ->assertStatus(404);
    }

    public function test_public_settings_endpoint_works_without_authentication(): void
    {
        Setting::create(['key' => 'site_name', 'value' => 'Pathway', 'group' => 'general']);

        $this->getJson('/api/v1/settings/public')
            ->assertOk()
            ->assertJsonPath('data.site_name', 'Pathway');
    }
}
