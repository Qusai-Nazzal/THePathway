<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListAdminServicesRequest;
use App\Http\Requests\StoreServiceRequest;
use App\Http\Requests\UpdateServiceRequest;
use App\Http\Requests\UpdateServiceVisibilityRequest;
use App\Http\Resources\AdminServiceResource;
use App\Http\Responses\ApiResponse;
use App\Models\Service;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ServiceController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListAdminServicesRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Service::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $services = Service::query()
            ->select([
                'id', 'title', 'slug', 'excerpt', 'featured_image_id',
                'seo_title', 'seo_description', 'is_visible', 'sort_order',
                'created_at', 'updated_at',
            ])
            ->with(['featuredImage', 'categories'])
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where('title', 'like', $term);
            })
            ->when(isset($filters['visible']), fn (Builder $query): Builder => $query->where(
                'is_visible',
                filter_var($filters['visible'], FILTER_VALIDATE_BOOLEAN)
            ))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($perPage);

        return ApiResponse::success(AdminServiceResource::collection($services->items()), meta: [
            'current_page' => $services->currentPage(),
            'per_page' => $services->perPage(),
            'total' => $services->total(),
            'last_page' => $services->lastPage(),
        ]);
    }

    public function store(StoreServiceRequest $request): JsonResponse
    {
        Gate::authorize('create', Service::class);

        $validated = $request->validated();
        $categoryIds = $validated['category_ids'] ?? [];
        unset($validated['category_ids']);

        $service = DB::transaction(function () use ($validated, $categoryIds): Service {
            $service = Service::create($validated);
            $service->categories()->sync($categoryIds);

            return $service;
        });

        return ApiResponse::success(new AdminServiceResource($service->load(['featuredImage', 'categories'])), 'Service created successfully.', 201);
    }

    public function show(Service $service): JsonResponse
    {
        Gate::authorize('view', $service);

        return ApiResponse::success(new AdminServiceResource($service->load(['featuredImage', 'categories'])));
    }

    public function update(UpdateServiceRequest $request, Service $service): JsonResponse
    {
        Gate::authorize('update', $service);

        $validated = $request->validated();
        $hasCategories = array_key_exists('category_ids', $validated);
        $categoryIds = $validated['category_ids'] ?? [];
        unset($validated['category_ids']);

        DB::transaction(function () use ($service, $validated, $hasCategories, $categoryIds): void {
            $service->update($validated);

            if ($hasCategories) {
                $service->categories()->sync($categoryIds);
            }
        });

        return ApiResponse::success(new AdminServiceResource($service->fresh()->load(['featuredImage', 'categories'])), 'Service updated successfully.');
    }

    public function updateVisibility(UpdateServiceVisibilityRequest $request, Service $service): JsonResponse
    {
        Gate::authorize('update', $service);

        $service->update([
            'is_visible' => (bool) $request->validated('is_visible'),
        ]);

        return ApiResponse::success(new AdminServiceResource($service->fresh()->load(['featuredImage', 'categories'])), 'Service visibility updated successfully.');
    }

    public function destroy(Service $service): JsonResponse
    {
        Gate::authorize('delete', $service);

        $service->delete();

        return ApiResponse::success([], 'Service deleted successfully.');
    }
}
