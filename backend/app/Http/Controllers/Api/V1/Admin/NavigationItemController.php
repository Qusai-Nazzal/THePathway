<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListNavigationItemsRequest;
use App\Http\Requests\StoreNavigationItemRequest;
use App\Http\Requests\UpdateNavigationItemRequest;
use App\Http\Resources\NavigationItemResource;
use App\Http\Responses\ApiResponse;
use App\Models\NavigationItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class NavigationItemController extends Controller
{
    public function index(ListNavigationItemsRequest $request): JsonResponse
    {
        Gate::authorize('navigation.manage');
        $items = NavigationItem::query()
            ->when($request->validated('location'), fn (Builder $query, string $location): Builder => $query->where('location', $location))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ApiResponse::success(NavigationItemResource::collection($items));
    }

    public function store(StoreNavigationItemRequest $request): JsonResponse
    {
        Gate::authorize('navigation.manage');

        $item = NavigationItem::create($request->validated());

        return ApiResponse::success(new NavigationItemResource($item->fresh()), 'Navigation item created successfully.', 201);
    }

    public function update(UpdateNavigationItemRequest $request, NavigationItem $navigationItem): JsonResponse
    {
        Gate::authorize('navigation.manage');

        $navigationItem->update($request->validated());

        return ApiResponse::success(new NavigationItemResource($navigationItem->fresh()), 'Navigation item updated successfully.');
    }

    public function destroy(NavigationItem $navigationItem): JsonResponse
    {
        Gate::authorize('navigation.manage');

        $navigationItem->delete();

        return ApiResponse::success([], 'Navigation item deleted successfully.');
    }
}
