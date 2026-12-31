<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListMediaRequest;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\AdminMediaResource;
use App\Http\Responses\ApiResponse;
use App\Models\Media;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class MediaController extends Controller
{
    private const DISK = 'public';

    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListMediaRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Media::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $media = Media::query()
            ->withCount(['pages', 'posts', 'services'])
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where('original_name', 'like', $term);
            })
            ->when($filters['mime_type'] ?? null, fn (Builder $query, string $mimeType): Builder => $query->where('mime_type', $mimeType))
            ->when($filters['sort'] ?? null, function (Builder $query, string $sort): Builder {
                return match ($sort) {
                    'oldest' => $query->orderBy('created_at')->orderBy('id'),
                    'name' => $query->orderBy('original_name')->orderBy('id'),
                    'largest' => $query->orderByDesc('size')->orderByDesc('id'),
                    'smallest' => $query->orderBy('size')->orderBy('id'),
                    default => $query->orderByDesc('created_at')->orderByDesc('id'),
                };
            }, fn (Builder $query): Builder => $query->orderByDesc('created_at')->orderByDesc('id'))
            ->paginate($perPage);

        return ApiResponse::success(AdminMediaResource::collection($media->items()), meta: [
            'current_page' => $media->currentPage(),
            'per_page' => $media->perPage(),
            'total' => $media->total(),
            'last_page' => $media->lastPage(),
        ]);
    }

    public function store(StoreMediaRequest $request): JsonResponse
    {
        Gate::authorize('create', Media::class);

        $file = $request->file('file');

        $extension = match ($file->getMimeType()) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            default => null,
        };

        if ($extension === null) {
            return ApiResponse::error('The uploaded file type is not supported.', [
                'file' => ['The uploaded file type is not supported.'],
            ], 422);
        }

        $directory = 'media/'.now()->format('Y/m');
        $filename = Str::uuid().'.'.$extension;
        $storedPath = Storage::disk(self::DISK)->putFileAs($directory, $file, $filename);

        if ($storedPath === false) {
            return ApiResponse::error('Failed to store the uploaded file.', [], 500);
        }

        try {
            $dimensions = @getimagesize($file->getRealPath()) ?: [0, 0];

            $media = Media::create([
                'uploaded_by' => $request->user()->id,
                'disk' => self::DISK,
                'path' => $storedPath,
                'original_name' => basename((string) $file->getClientOriginalName()),
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
                'alt_text' => $request->validated('alt_text'),
                'width' => $dimensions[0] ?: null,
                'height' => $dimensions[1] ?: null,
            ]);
        } catch (Throwable $exception) {
            Storage::disk(self::DISK)->delete($storedPath);
            report($exception);

            return ApiResponse::error('Failed to save the media information.', [], 500);
        }

        $media->loadCount(['pages', 'posts', 'services']);

        return ApiResponse::success(new AdminMediaResource($media), 'Media uploaded successfully.', 201);
    }

    public function show(Media $media): JsonResponse
    {
        Gate::authorize('view', $media);

        $media->loadCount(['pages', 'posts', 'services']);

        return ApiResponse::success(new AdminMediaResource($media));
    }

    public function destroy(Media $media): JsonResponse
    {
        Gate::authorize('delete', $media);

        $inUse = $media->pages()->exists()
            || $media->posts()->exists()
            || $media->services()->exists();

        if ($inUse) {
            throw new AuthorizationException('Media is in use by existing content and cannot be deleted.');
        }

        try {
            DB::transaction(fn (): bool => $media->delete());
        } catch (QueryException) {
            throw new AuthorizationException('Media is in use by existing content and cannot be deleted.');
        }

        if (! Storage::disk($media->disk)->delete($media->path)) {
            Log::warning('Failed to delete media file from storage.', [
                'media_id' => $media->id,
                'disk' => $media->disk,
            ]);
        }

        return ApiResponse::success([], 'Media deleted successfully.');
    }
}
