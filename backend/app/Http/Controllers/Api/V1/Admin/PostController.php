<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListAdminPostsRequest;
use App\Http\Requests\StorePostRequest;
use App\Http\Requests\UpdatePostRequest;
use App\Http\Resources\AdminPostResource;
use App\Http\Responses\ApiResponse;
use App\Models\Post;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class PostController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListAdminPostsRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Post::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $posts = Post::query()
            ->select([
                'id', 'title', 'slug', 'excerpt', 'featured_image_id', 'author_id',
                'seo_title', 'seo_description', 'status', 'published_at',
                'created_at', 'updated_at',
            ])
            ->with(['author', 'featuredImage', 'categories'])
            ->when($filters['status'] ?? null, fn (Builder $query, string $status): Builder => $query->where('status', $status))
            ->when($filters['category'] ?? null, fn (Builder $query, string $category): Builder => $query->whereHas(
                'categories',
                fn (Builder $categoryQuery): Builder => $categoryQuery->where('slug', $category)
            ))
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where('title', 'like', $term);
            })
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ApiResponse::success(AdminPostResource::collection($posts->items()), meta: [
            'current_page' => $posts->currentPage(),
            'per_page' => $posts->perPage(),
            'total' => $posts->total(),
            'last_page' => $posts->lastPage(),
        ]);
    }

    public function store(StorePostRequest $request): JsonResponse
    {
        Gate::authorize('create', Post::class);

        $validated = $request->validated();
        $categoryIds = $validated['category_ids'] ?? [];
        unset($validated['category_ids']);

        $post = DB::transaction(function () use ($request, $validated, $categoryIds): Post {
            $post = Post::create(array_merge($validated, [
                'author_id' => $request->user()->id,
                'status' => 'draft',
                'published_at' => null,
            ]));

            $post->categories()->sync($categoryIds);

            return $post;
        });

        return ApiResponse::success(new AdminPostResource($post->load(['author', 'featuredImage', 'categories'])), 'Post created successfully.', 201);
    }

    public function show(Post $post): JsonResponse
    {
        Gate::authorize('view', $post);

        return ApiResponse::success(new AdminPostResource($post->load(['author', 'featuredImage', 'categories'])));
    }

    public function update(UpdatePostRequest $request, Post $post): JsonResponse
    {
        Gate::authorize('update', $post);

        $validated = $request->validated();
        $hasCategories = array_key_exists('category_ids', $validated);
        $categoryIds = $validated['category_ids'] ?? [];
        unset($validated['category_ids']);

        DB::transaction(function () use ($post, $validated, $hasCategories, $categoryIds): void {
            $post->update($validated);

            if ($hasCategories) {
                $post->categories()->sync($categoryIds);
            }
        });

        return ApiResponse::success(new AdminPostResource($post->fresh()->load(['author', 'featuredImage', 'categories'])), 'Post updated successfully.');
    }

    public function destroy(Post $post): JsonResponse
    {
        Gate::authorize('delete', $post);

        $post->delete();

        return ApiResponse::success([], 'Post deleted successfully.');
    }

    public function publish(Post $post): JsonResponse
    {
        Gate::authorize('publish', $post);

        $post->update([
            'status' => 'published',
            'published_at' => now(),
        ]);

        return ApiResponse::success(new AdminPostResource($post->fresh()->load(['author', 'featuredImage', 'categories'])), 'Post published successfully.');
    }

    public function archive(Post $post): JsonResponse
    {
        Gate::authorize('archive', $post);

        $post->update([
            'status' => 'archived',
        ]);

        return ApiResponse::success(new AdminPostResource($post->fresh()->load(['author', 'featuredImage', 'categories'])), 'Post archived successfully.');
    }
}
