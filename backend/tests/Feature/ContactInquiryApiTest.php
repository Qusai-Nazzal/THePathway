<?php

namespace Tests\Feature;

use App\Models\Inquiry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ContactInquiryApiTest extends TestCase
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

    private function createInquiry(array $attributes = []): Inquiry
    {
        return Inquiry::create(array_merge([
            'name' => 'Jane Visitor',
            'email' => 'jane@example.com',
            'phone' => '0123456789',
            'subject' => 'Career question',
            'message' => 'I would like some advice.',
        ], $attributes));
    }

    public function test_public_contact_submission_stores_new_inquiry_and_ignores_admin_fields(): void
    {
        $response = $this->postJson('/api/v1/contact', [
            'name' => 'Jane Visitor',
            'email' => 'jane@example.com',
            'phone' => '0123456789',
            'subject' => 'Career question',
            'message' => 'I would like some advice.',
            'status' => 'archived',
            'admin_notes' => 'should-not-be-stored',
            'handled_by' => 99999,
            'handled_at' => '2020-01-01 00:00:00',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data', []);

        $this->assertDatabaseHas('inquiries', [
            'name' => 'Jane Visitor',
            'email' => 'jane@example.com',
            'status' => 'new',
            'admin_notes' => null,
            'handled_by' => null,
            'handled_at' => null,
        ]);
        $this->assertStringNotContainsString('should-not-be-stored', $response->getContent());
    }

    public function test_contact_submission_validation_errors(): void
    {
        $this->postJson('/api/v1/contact', [])
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonValidationErrors(['name', 'email', 'message']);

        $this->postJson('/api/v1/contact', [
            'name' => 'Jane Visitor',
            'email' => 'not-an-email',
            'message' => 'Hello.',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        $this->assertDatabaseCount('inquiries', 0);
    }

    public function test_contact_submission_is_rate_limited(): void
    {
        for ($attempt = 0; $attempt < 10; $attempt++) {
            $this->postJson('/api/v1/contact', [
                'name' => 'Jane Visitor',
                'email' => 'jane@example.com',
                'message' => 'Hello.',
            ])->assertStatus(201);
        }

        $this->postJson('/api/v1/contact', [
            'name' => 'Jane Visitor',
            'email' => 'jane@example.com',
            'message' => 'Hello.',
        ])
            ->assertStatus(429)
            ->assertJsonPath('success', false);
    }

    public function test_dashboard_inquiry_endpoints_require_authentication(): void
    {
        $inquiry = $this->createInquiry();

        $this->getJson('/api/v1/admin/inquiries')->assertStatus(401);
        $this->getJson("/api/v1/admin/inquiries/{$inquiry->id}")->assertStatus(401);
        $this->patchJson("/api/v1/admin/inquiries/{$inquiry->id}", ['status' => 'responded'])->assertStatus(401);
    }

    public function test_editor_and_admin_can_list_and_view_inquiries(): void
    {
        $inquiry = $this->createInquiry();
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        $this->withHeaders($this->bearerHeaders($editor))
            ->getJson('/api/v1/admin/inquiries')
            ->assertOk()
            ->assertJsonPath('data.0.id', $inquiry->id)
            ->assertJsonPath('data.0.status', 'new')
            ->assertJsonPath('meta.total', 1);

        $this->app['auth']->forgetGuards();

        $this->withHeaders($this->bearerHeaders($admin))
            ->getJson("/api/v1/admin/inquiries/{$inquiry->id}")
            ->assertOk()
            ->assertJsonPath('data.email', 'jane@example.com')
            ->assertJsonPath('data.message', 'I would like some advice.')
            ->assertJsonPath('data.handler', null);
    }

    public function test_inquiry_listing_filters_by_status_and_paginates_newest_first(): void
    {
        $editor = $this->createUser();

        for ($i = 0; $i < 20; $i++) {
            $inquiry = $this->createInquiry([
                'name' => "Visitor {$i}",
                'email' => "visitor{$i}@example.com",
            ]);
            $inquiry->created_at = now()->subDays($i);
            $inquiry->save();
        }

        $inProgress = $this->createInquiry([
            'name' => 'In Progress',
            'email' => 'progress@example.com',
            'status' => 'in_progress',
        ]);

        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries')
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.per_page', 15)
            ->assertJsonPath('meta.total', 21)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('data.0.id', $inProgress->id);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries?status=in_progress')
            ->assertOk()
            ->assertJsonPath('data.0.id', $inProgress->id)
            ->assertJsonPath('meta.total', 1);

        $this->getJson('/api/v1/admin/inquiries?status=invalid', $headers)
            ->assertStatus(422);
    }

    public function test_update_assigns_handler_and_handled_at_server_side(): void
    {
        $editor = $this->createUser(User::ROLE_EDITOR, 'editor@example.com');
        $other = $this->createUser(User::ROLE_ADMIN, 'other@example.com');
        $inquiry = $this->createInquiry();

        $before = now();

        $response = $this->withHeaders($this->bearerHeaders($editor))
            ->patchJson("/api/v1/admin/inquiries/{$inquiry->id}", [
                'status' => 'responded',
                'admin_notes' => 'Replied by email.',
                'handled_by' => $other->id,
                'handled_at' => '2020-01-01 00:00:00',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.status', 'responded')
            ->assertJsonPath('data.admin_notes', 'Replied by email.')
            ->assertJsonPath('data.handled_by', $editor->id)
            ->assertJsonPath('data.handler.email', 'editor@example.com');

        $fresh = $inquiry->fresh();
        $this->assertSame($editor->id, $fresh->handled_by);
        $this->assertNotNull($fresh->handled_at);
        $this->assertTrue($fresh->handled_at->greaterThanOrEqualTo($before->copy()->startOfSecond()));
    }

    public function test_inquiry_listing_searches_name_email_subject_but_not_message_and_omits_details(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $this->createInquiry([
            'name' => 'Alice Booker',
            'email' => 'alice@example.com',
            'subject' => 'Coaching plans',
            'message' => str_repeat('padding ', 40).'unicorns appear only deep in the message body',
            'admin_notes' => 'internal-only-note',
        ]);
        $this->createInquiry([
            'name' => 'Bob Stone',
            'email' => 'bob@example.com',
            'subject' => 'Team workshop',
            'message' => 'Another message.',
        ]);

        $response = $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries?search=Alice');

        $response->assertOk()->assertJsonPath('meta.total', 1);

        $item = $response->json('data.0');
        $this->assertArrayNotHasKey('message', $item);
        $this->assertArrayNotHasKey('admin_notes', $item);
        $this->assertStringEndsWith('...', $item['message_preview']);
        $this->assertStringNotContainsString('unicorns', $response->getContent());

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries?search=bob@example.com')
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries?search=workshop')
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        // Message contents are not searched.
        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries?search=unicorns')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);
    }

    public function test_editor_can_delete_inquiry_and_admin_can_view_notes_privately(): void
    {
        $editor = $this->createUser();
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');
        $inquiry = $this->createInquiry(['admin_notes' => 'Called the client.']);

        $this->withHeaders($this->bearerHeaders($admin))
            ->getJson("/api/v1/admin/inquiries/{$inquiry->id}")
            ->assertOk()
            ->assertJsonPath('data.admin_notes', 'Called the client.');

        $this->app['auth']->forgetGuards();

        $this->withHeaders($this->bearerHeaders($editor))
            ->deleteJson("/api/v1/admin/inquiries/{$inquiry->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('inquiries', ['id' => $inquiry->id]);
    }

    public function test_unauthenticated_inquiry_deletion_is_rejected(): void
    {
        $inquiry = $this->createInquiry();

        $this->deleteJson("/api/v1/admin/inquiries/{$inquiry->id}")
            ->assertStatus(401);

        $this->assertDatabaseHas('inquiries', ['id' => $inquiry->id]);
    }

    public function test_update_inquiry_validation_and_missing_inquiry(): void
    {
        $editor = $this->createUser();
        $inquiry = $this->createInquiry();
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->patchJson("/api/v1/admin/inquiries/{$inquiry->id}", ['status' => 'bogus'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->withHeaders($headers)
            ->patchJson('/api/v1/admin/inquiries/99999', ['status' => 'responded'])
            ->assertStatus(404)
            ->assertJsonPath('success', false);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/inquiries/99999')
            ->assertStatus(404);
    }
}
