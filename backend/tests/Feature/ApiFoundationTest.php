<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiFoundationTest extends TestCase
{
    use RefreshDatabase;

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
     * @return array<string, string>
     */
    private function bearerHeaders(User $user): array
    {
        return [
            'Authorization' => 'Bearer '.$user->createToken('api')->plainTextToken,
        ];
    }

    private function resetAuthGuard(): void
    {
        // The auth guard memoizes the resolved user across requests made
        // within a single test; forget it when switching tokens/users.
        $this->app['auth']->forgetGuards();
    }

    public function test_health_endpoint_returns_success_envelope(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('message', 'Request completed successfully.')
            ->assertJsonPath('data.status', 'ok');
    }

    public function test_login_success_returns_token_and_safe_user(): void
    {
        $user = $this->createUser();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'user@example.com',
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.user.email', 'user@example.com')
            ->assertJsonPath('data.user.role', 'editor');

        $this->assertNotEmpty($response->json('data.access_token'));
        $this->assertContains('dashboard.access', $response->json('data.abilities'));
        $this->assertContains('content.create', $response->json('data.abilities'));
        $this->assertNotContains('content.publish', $response->json('data.abilities'));
        $this->assertNotContains('users.manage', $response->json('data.abilities'));

        $this->assertArrayNotHasKey('password', $response->json('data.user'));
        $this->assertArrayNotHasKey('remember_token', $response->json('data.user'));
        $this->assertStringNotContainsString($user->password, $response->getContent());
    }

    public function test_login_with_invalid_credentials_returns_unauthorized(): void
    {
        $this->createUser();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'user@example.com',
            'password' => 'wrong-password',
        ])
            ->assertStatus(401)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Invalid credentials.')
            ->assertJsonValidationErrors('email')
            ->assertJsonMissingPath('data.access_token');
    }

    public function test_login_validation_errors_return_unprocessable_envelope(): void
    {
        $this->postJson('/api/v1/auth/login', [])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_is_throttled_after_repeated_failures(): void
    {
        $this->createUser();

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'user@example.com',
                'password' => 'wrong-password',
            ])->assertStatus(401);
        }

        $this->postJson('/api/v1/auth/login', [
            'email' => 'user@example.com',
            'password' => 'wrong-password',
        ])
            ->assertStatus(429)
            ->assertJsonPath('success', false);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/v1/auth/me')
            ->assertStatus(401)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_me_returns_safe_user_and_abilities_for_editor(): void
    {
        $user = $this->createUser();

        $response = $this->withHeaders($this->bearerHeaders($user))
            ->getJson('/api/v1/auth/me');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.id', $user->id)
            ->assertJsonPath('data.user.role', 'editor');

        $this->assertArrayNotHasKey('password', $response->json('data.user'));
        $this->assertStringNotContainsString($user->password, $response->getContent());
        $this->assertContains('inquiries.view', $response->json('data.abilities'));
        $this->assertContains('media.manage', $response->json('data.abilities'));
        $this->assertNotContains('settings.manage', $response->json('data.abilities'));
        $this->assertNotContains('navigation.manage', $response->json('data.abilities'));
    }

    public function test_logout_revokes_current_token(): void
    {
        $this->createUser();

        $token = $this->postJson('/api/v1/auth/login', [
            'email' => 'user@example.com',
            'password' => 'password',
        ])->json('data.access_token');

        $headers = ['Authorization' => 'Bearer '.$token];

        $this->withHeaders($headers)
            ->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->resetAuthGuard();

        $this->withHeaders($headers)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);
    }

    public function test_role_authorization_abilities(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        foreach (['dashboard.access', 'content.create', 'content.update', 'categories.manage', 'media.manage', 'inquiries.view', 'inquiries.update'] as $ability) {
            $this->assertTrue($editor->can($ability), "Editor should be able to {$ability}.");
            $this->assertTrue($admin->can($ability), "Admin should be able to {$ability}.");
        }

        foreach (['content.publish', 'content.archive', 'users.manage', 'settings.manage', 'navigation.manage'] as $ability) {
            $this->assertFalse($editor->can($ability), "Editor should not be able to {$ability}.");
            $this->assertTrue($admin->can($ability), "Admin should be able to {$ability}.");
        }
    }

    public function test_editor_cannot_list_users(): void
    {
        $editor = $this->createUser();

        $this->withHeaders($this->bearerHeaders($editor))
            ->getJson('/api/v1/users')
            ->assertStatus(403)
            ->assertJsonPath('success', false);
    }

    public function test_admin_can_list_users_and_update_another_users_role(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $target = $this->createUser(User::ROLE_EDITOR, 'target@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.email', 'admin@example.com')
            ->assertJsonPath('data.1.email', 'target@example.com');

        $this->withHeaders($headers)
            ->patchJson("/api/v1/users/{$target->id}/role", ['role' => 'admin'])
            ->assertOk()
            ->assertJsonPath('data.role', 'admin');

        $this->assertDatabaseHas('users', ['id' => $target->id, 'role' => 'admin']);
    }

    public function test_role_escalation_is_prevented(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        // An editor cannot change roles, including their own.
        $this->withHeaders($this->bearerHeaders($editor))
            ->patchJson("/api/v1/users/{$editor->id}/role", ['role' => 'admin'])
            ->assertStatus(403);

        $this->assertSame('editor', $editor->fresh()->role);

        // An admin cannot change their own role.
        $this->resetAuthGuard();

        $this->withHeaders($this->bearerHeaders($admin))
            ->patchJson("/api/v1/users/{$admin->id}/role", ['role' => 'editor'])
            ->assertStatus(403);

        $this->assertSame('admin', $admin->fresh()->role);

        // Only approved role values are accepted.
        $this->withHeaders($this->bearerHeaders($admin))
            ->patchJson("/api/v1/users/{$editor->id}/role", ['role' => 'superadmin'])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors('role');

        $this->assertSame('editor', $editor->fresh()->role);
    }

    public function test_missing_user_returns_not_found_envelope(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        $this->withHeaders($this->bearerHeaders($admin))
            ->patchJson('/api/v1/users/99999/role', ['role' => 'editor'])
            ->assertStatus(404)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'The requested resource was not found.');
    }
}
