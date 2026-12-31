<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListPostsRequest;
use App\Http\Resources\PostResource;
use App\Http\Responses\ApiResponse;
use App\Models\Post;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class PublicPostController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListPostsRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $posts = Post::query()
            ->published()
            ->with(['author', 'featuredImage', 'categories'])
            ->when($filters['category'] ?? null, fn (Builder $query, string $category): Builder => $query->whereHas(
                'categories',
                fn (Builder $categoryQuery): Builder => $categoryQuery->where('slug', $category)
            ))
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where('title', 'like', $term);
            })
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ApiResponse::success(PostResource::collection($posts->items()), meta: [
            'current_page' => $posts->currentPage(),
            'per_page' => $posts->perPage(),
            'total' => $posts->total(),
            'last_page' => $posts->lastPage(),
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        $post = Post::query()
            ->published()
            ->where('slug', $slug)
            ->with(['author', 'featuredImage', 'categories'])
            ->firstOrFail();

        return ApiResponse::success(new PostResource($post));
    }
}
