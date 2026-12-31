<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListAdminCategoriesRequest;
use App\Http\Requests\StoreCategoryRequest;
use App\Http\Requests\UpdateCategoryRequest;
use App\Http\Resources\AdminCategoryResource;
use App\Http\Responses\ApiResponse;
use App\Models\Category;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class CategoryController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListAdminCategoriesRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Category::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $categories = Category::query()
            ->withCount(['posts', 'services'])
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where('name', 'like', $term);
            })
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($perPage);

        return ApiResponse::success(AdminCategoryResource::collection($categories->items()), meta: [
            'current_page' => $categories->currentPage(),
            'per_page' => $categories->perPage(),
            'total' => $categories->total(),
            'last_page' => $categories->lastPage(),
        ]);
    }

    public function store(StoreCategoryRequest $request): JsonResponse
    {
        Gate::authorize('create', Category::class);

        $category = Category::create($request->validated())->loadCount(['posts', 'services']);

        return ApiResponse::success(new AdminCategoryResource($category), 'Category created successfully.', 201);
    }

    public function show(Category $category): JsonResponse
    {
        Gate::authorize('view', $category);

        return ApiResponse::success(new AdminCategoryResource($category->loadCount(['posts', 'services'])));
    }

    public function update(UpdateCategoryRequest $request, Category $category): JsonResponse
    {
        Gate::authorize('update', $category);

        $category->update($request->validated());

        return ApiResponse::success(new AdminCategoryResource($category->fresh()->loadCount(['posts', 'services'])), 'Category updated successfully.');
    }

    public function destroy(Category $category): JsonResponse
    {
        Gate::authorize('delete', $category);

        $category->delete();

        return ApiResponse::success([], 'Category deleted successfully.');
    }
}
