<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListAdminPagesRequest;
use App\Http\Requests\StorePageRequest;
use App\Http\Requests\UpdatePageRequest;
use App\Http\Resources\AdminPageResource;
use App\Http\Responses\ApiResponse;
use App\Models\Page;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class PageController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListAdminPagesRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Page::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $pages = Page::query()
            ->select([
                'id', 'title', 'slug', 'excerpt', 'featured_image_id', 'created_by',
                'seo_title', 'seo_description', 'status', 'published_at',
                'created_at', 'updated_at',
            ])
            ->with(['creator', 'featuredImage'])
            ->when($filters['status'] ?? null, fn (Builder $query, string $status): Builder => $query->where('status', $status))
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where('title', 'like', $term);
            })
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ApiResponse::success(AdminPageResource::collection($pages->items()), meta: [
            'current_page' => $pages->currentPage(),
            'per_page' => $pages->perPage(),
            'total' => $pages->total(),
            'last_page' => $pages->lastPage(),
        ]);
    }

    public function store(StorePageRequest $request): JsonResponse
    {
        Gate::authorize('create', Page::class);

        $page = Page::create(array_merge($request->validated(), [
            'created_by' => $request->user()->id,
            'status' => 'draft',
            'published_at' => null,
        ]));

        return ApiResponse::success(new AdminPageResource($page->load(['creator', 'featuredImage'])), 'Page created successfully.', 201);
    }

    public function show(Page $page): JsonResponse
    {
        Gate::authorize('view', $page);

        return ApiResponse::success(new AdminPageResource($page->load(['creator', 'featuredImage'])));
    }

    public function update(UpdatePageRequest $request, Page $page): JsonResponse
    {
        Gate::authorize('update', $page);

        $page->update($request->validated());

        return ApiResponse::success(new AdminPageResource($page->fresh()->load(['creator', 'featuredImage'])), 'Page updated successfully.');
    }

    public function destroy(Page $page): JsonResponse
    {
        Gate::authorize('delete', $page);

        $page->delete();

        return ApiResponse::success([], 'Page deleted successfully.');
    }

    public function publish(Page $page): JsonResponse
    {
        Gate::authorize('publish', $page);

        $page->update([
            'status' => 'published',
            'published_at' => now(),
        ]);

        return ApiResponse::success(new AdminPageResource($page->fresh()->load(['creator', 'featuredImage'])), 'Page published successfully.');
    }

    public function archive(Page $page): JsonResponse
    {
        Gate::authorize('archive', $page);

        $page->update([
            'status' => 'archived',
        ]);

        return ApiResponse::success(new AdminPageResource($page->fresh()->load(['creator', 'featuredImage'])), 'Page archived successfully.');
    }
}
