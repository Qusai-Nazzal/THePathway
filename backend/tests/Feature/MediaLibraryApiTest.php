<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MediaLibraryApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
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

    private function createUser(string $role = User::ROLE_EDITOR, string $email = 'user@example.com'): User
    {
        return User::create([
            'name' => 'Test User',
            'email' => $email,
            'password' => 'password',
            'role' => $role,
        ]);
    }

    private function createMediaRecord(array $attributes = []): Media
    {
        return Media::create(array_merge([
            'disk' => 'public',
            'path' => 'media/manual.jpg',
            'original_name' => 'manual.jpg',
            'mime_type' => 'image/jpeg',
            'size' => 100,
        ], $attributes));
    }

    public function test_editor_can_upload_image_and_uploader_is_assigned_server_side(): void
    {
        $editor = $this->createUser();
        $other = $this->createUser(User::ROLE_ADMIN, 'other@example.com');

        $response = $this->withHeaders($this->bearerHeaders($editor))
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->image('photo.png', 1200, 800),
                'alt_text' => 'Team photo',
                'uploaded_by' => $other->id,
                'disk' => 'local',
                'path' => '../../evil.jpg',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.uploaded_by', $editor->id)
            ->assertJsonPath('data.mime_type', 'image/png')
            ->assertJsonPath('data.width', 1200)
            ->assertJsonPath('data.height', 800)
            ->assertJsonPath('data.alt_text', 'Team photo')
            ->assertJsonPath('data.original_name', 'photo.png')
            ->assertJsonPath('data.featured_counts.posts', 0);

        $media = Media::first();
        $this->assertSame($editor->id, $media->uploaded_by);
        $this->assertSame('public', $media->disk);
        $this->assertMatchesRegularExpression('#^media/\d{4}/\d{2}/[a-f0-9-]+\.png$#', $media->path);
        $this->assertStringContainsString('/storage/'.$media->path, $response->json('data.url'));
        Storage::disk('public')->assertExists($media->path);
    }

    public function test_uploaded_filename_is_generated_safely_regardless_of_client_name(): void
    {
        $editor = $this->createUser();

        $this->withHeaders($this->bearerHeaders($editor))
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->image('../../evil.png', 10, 10),
            ])
            ->assertStatus(201);

        $media = Media::first();
        $this->assertSame('evil.png', $media->original_name);
        $this->assertMatchesRegularExpression('#^media/\d{4}/\d{2}/[a-f0-9-]+\.png$#', $media->path);
        $this->assertStringNotContainsString('..', $media->path);
    }

    public function test_invalid_mime_types_and_executables_are_rejected_without_records(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');

        $this->withHeaders($headers)
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->createWithContent('evil.php', '<?php echo 1;', 'application/x-php'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');

        $this->assertDatabaseCount('media', 0);
        $this->assertCount(0, Storage::disk('public')->allFiles());
    }

    public function test_oversized_upload_is_rejected_without_record(): void
    {
        $editor = $this->createUser();

        $this->withHeaders($this->bearerHeaders($editor))
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->image('big.png', 10, 10)->size(10241),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');

        $this->assertDatabaseCount('media', 0);
    }

    public function test_media_listing_is_paginated_and_show_returns_counts(): void
    {
        $editor = $this->createUser();

        for ($i = 0; $i < 20; $i++) {
            $media = $this->createMediaRecord([
                'path' => "media/manual-{$i}.jpg",
                'original_name' => "manual-{$i}.jpg",
            ]);
            $media->created_at = now()->subDays($i);
            $media->save();
        }

        $headers = $this->bearerHeaders($editor);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media')
            ->assertOk()
            ->assertJsonCount(15, 'data')
            ->assertJsonPath('meta.total', 20)
            ->assertJsonPath('meta.last_page', 2);

        $first = Media::orderByDesc('created_at')->orderByDesc('id')->first();

        $this->withHeaders($headers)
            ->getJson("/api/v1/admin/media/{$first->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $first->id)
            ->assertJsonPath('data.featured_counts.pages', 0)
            ->assertJsonPath('data.featured_counts.posts', 0)
            ->assertJsonPath('data.featured_counts.services', 0);
    }

    public function test_referenced_media_cannot_be_deleted(): void
    {
        $editor = $this->createUser();
        $media = $this->createMediaRecord(['path' => 'media/referenced.jpg']);
        Storage::disk('public')->put('media/referenced.jpg', 'image-bytes');
        Post::create([
            'title' => 'Post',
            'slug' => 'post',
            'body' => 'Body.',
            'featured_image_id' => $media->id,
        ]);

        $this->withHeaders($this->bearerHeaders($editor))
            ->deleteJson("/api/v1/admin/media/{$media->id}")
            ->assertStatus(403)
            ->assertJsonPath('success', false);

        $this->assertDatabaseHas('media', ['id' => $media->id]);
        Storage::disk('public')->assertExists('media/referenced.jpg');
    }

    public function test_unreferenced_media_record_and_file_are_deleted(): void
    {
        $editor = $this->createUser();
        $media = $this->createMediaRecord(['path' => 'media/removable.jpg']);
        Storage::disk('public')->put('media/removable.jpg', 'image-bytes');

        $this->withHeaders($this->bearerHeaders($editor))
            ->deleteJson("/api/v1/admin/media/{$media->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('media', ['id' => $media->id]);
        Storage::disk('public')->assertMissing('media/removable.jpg');
    }

    public function test_media_listing_searches_filters_by_type_sorts_and_paginates(): void
    {
        $editor = $this->createUser();
        $headers = $this->bearerHeaders($editor);

        $this->createMediaRecord([
            'path' => 'media/alpha.jpg', 'original_name' => 'alpha-photo.jpg',
            'mime_type' => 'image/jpeg', 'size' => 300,
        ]);
        $this->createMediaRecord([
            'path' => 'media/beta.png', 'original_name' => 'beta-graphic.png',
            'mime_type' => 'image/png', 'size' => 100,
        ]);
        $this->createMediaRecord([
            'path' => 'media/gamma.jpg', 'original_name' => 'gamma-photo.jpg',
            'mime_type' => 'image/jpeg', 'size' => 200,
        ]);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media?search=photo')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media?mime_type=image/png')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.original_name', 'beta-graphic.png');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media?sort=name')
            ->assertOk()
            ->assertJsonPath('data.0.original_name', 'alpha-photo.jpg')
            ->assertJsonPath('data.2.original_name', 'gamma-photo.jpg');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media?sort=largest')
            ->assertOk()
            ->assertJsonPath('data.0.original_name', 'alpha-photo.jpg');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media?per_page=2&page=2')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonCount(1, 'data');

        $this->withHeaders($headers)
            ->getJson('/api/v1/admin/media?mime_type=text/plain')
            ->assertStatus(422);
    }

    public function test_media_endpoints_require_authentication(): void
    {
        $this->getJson('/api/v1/admin/media')->assertStatus(401);

        $this->post('/api/v1/admin/media', [
            'file' => UploadedFile::fake()->image('photo.png', 10, 10),
        ])->assertStatus(401);
    }

    public function test_admin_can_also_upload_media(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'admin@example.com');

        $this->withHeaders($this->bearerHeaders($admin))
            ->post('/api/v1/admin/media', [
                'file' => UploadedFile::fake()->image('admin-photo.png', 10, 10),
            ])
            ->assertStatus(201);

        $this->assertDatabaseHas('media', ['mime_type' => 'image/png', 'uploaded_by' => $admin->id]);
    }
}
