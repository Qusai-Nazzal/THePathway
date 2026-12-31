<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserManagementApiTest extends TestCase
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

    private function createUser(string $role = User::ROLE_EDITOR, string $email = 'user@example.com', string $name = 'Test User'): User
    {
        return User::create([
            'name' => $name,
            'email' => $email,
            'password' => 'password',
            'role' => $role,
        ]);
    }

    public function test_admin_can_list_search_filter_and_paginate_users(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com', 'Alice Admin');
        $this->createUser(User::ROLE_EDITOR, 'bob@example.com', 'Bob Editor');
        $this->createUser(User::ROLE_EDITOR, 'carol@example.com', 'Carol Editor');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->getJson('/api/v1/users')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.email', 'admin@example.com');

        $this->withHeaders($headers)
            ->getJson('/api/v1/users?search=Bob')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.name', 'Bob Editor');

        $this->withHeaders($headers)
            ->getJson('/api/v1/users?search=carol@example.com')
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $this->withHeaders($headers)
            ->getJson('/api/v1/users?role=editor')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withHeaders($headers)
            ->getJson('/api/v1/users?per_page=2&page=2')
            ->assertOk()
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(1, 'data');

        $this->withHeaders($headers)
            ->getJson('/api/v1/users?role=bogus')
            ->assertStatus(422);
    }

    public function test_editor_is_denied_all_user_management_operations(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $target = $this->createUser(User::ROLE_EDITOR, 'target@example.com');
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)->getJson('/api/v1/users')->assertStatus(403);

        $this->withHeaders($headers)
            ->postJson('/api/v1/users', [
                'name' => 'New', 'email' => 'new@example.com',
                'password' => 'password123', 'password_confirmation' => 'password123',
                'role' => 'editor',
            ])
            ->assertStatus(403);

        $this->withHeaders($headers)
            ->putJson("/api/v1/users/{$target->id}", [
                'name' => 'Hijacked', 'email' => 'target@example.com',
            ])
            ->assertStatus(403);

        $this->withHeaders($headers)
            ->deleteJson("/api/v1/users/{$target->id}")
            ->assertStatus(403);

        $this->assertDatabaseHas('users', ['id' => $target->id, 'name' => 'Test User']);
        $this->assertDatabaseMissing('users', ['email' => 'new@example.com']);
    }

    public function test_admin_creates_user_with_hashed_password_and_validates_input(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $response = $this->withHeaders($headers)
            ->postJson('/api/v1/users', [
                'name' => 'New Editor',
                'email' => 'new-editor@example.com',
                'password' => 'secret-password',
                'password_confirmation' => 'secret-password',
                'role' => 'editor',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.email', 'new-editor@example.com')
            ->assertJsonPath('data.role', 'editor');

        $this->assertArrayNotHasKey('password', $response->json('data'));
        $this->assertStringNotContainsString('secret-password', $response->getContent());

        $created = User::where('email', 'new-editor@example.com')->first();
        $this->assertTrue(Hash::check('secret-password', $created->password));

        // Duplicate email
        $this->withHeaders($headers)
            ->postJson('/api/v1/users', [
                'name' => 'Dup',
                'email' => 'new-editor@example.com',
                'password' => 'secret-password',
                'password_confirmation' => 'secret-password',
                'role' => 'editor',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        // Invalid role
        $this->withHeaders($headers)
            ->postJson('/api/v1/users', [
                'name' => 'Bad Role',
                'email' => 'bad@example.com',
                'password' => 'secret-password',
                'password_confirmation' => 'secret-password',
                'role' => 'superadmin',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('role');

        // Short + mismatched password
        $this->withHeaders($headers)
            ->postJson('/api/v1/users', [
                'name' => 'Short',
                'email' => 'short@example.com',
                'password' => 'short',
                'password_confirmation' => 'different',
                'role' => 'editor',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_admin_updates_user_details_and_password(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $target = $this->createUser(User::ROLE_EDITOR, 'target@example.com', 'Old Name');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->putJson("/api/v1/users/{$target->id}", [
                'name' => 'New Name',
                'email' => 'renamed@example.com',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.email', 'renamed@example.com');

        // Password change is hashed and takes effect for login.
        $this->withHeaders($headers)
            ->putJson("/api/v1/users/{$target->id}", [
                'name' => 'New Name',
                'email' => 'renamed@example.com',
                'password' => 'brand-new-password',
                'password_confirmation' => 'brand-new-password',
            ])
            ->assertOk();

        $this->assertTrue(Hash::check('brand-new-password', $target->fresh()->password));

        $this->postJson('/api/v1/auth/login', [
            'email' => 'renamed@example.com',
            'password' => 'brand-new-password',
        ])->assertOk();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'renamed@example.com',
            'password' => 'password',
        ])->assertStatus(401);
    }

    public function test_admin_cannot_edit_or_delete_themselves_and_last_admin_is_protected(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->putJson("/api/v1/users/{$admin->id}", [
                'name' => 'Self Edit',
                'email' => 'admin@example.com',
            ])
            ->assertStatus(403);

        $this->withHeaders($headers)
            ->deleteJson("/api/v1/users/{$admin->id}")
            ->assertStatus(403);

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_admin_can_delete_another_user(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $target = $this->createUser(User::ROLE_EDITOR, 'target@example.com');
        $headers = $this->bearerHeaders($admin);

        $this->withHeaders($headers)
            ->deleteJson("/api/v1/users/{$target->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('users', ['id' => $target->id]);
    }

    public function test_user_management_requires_authentication(): void
    {
        $this->getJson('/api/v1/users')->assertStatus(401);
        $this->postJson('/api/v1/users', [
            'name' => 'X', 'email' => 'x@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
            'role' => 'editor',
        ])->assertStatus(401);
    }
}
