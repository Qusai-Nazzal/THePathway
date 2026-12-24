<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListNavigationItemsRequest;
use App\Http\Resources\PublicNavigationResource;
use App\Http\Responses\ApiResponse;
use App\Models\NavigationItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;

class PublicNavigationController extends Controller
{
    public function index(ListNavigationItemsRequest $request): JsonResponse
    {
        $items = NavigationItem::query()
            ->where('is_active', true)
            ->when($request->validated('location'), fn (Builder $query, string $location): Builder => $query->where('location', $location))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ApiResponse::success(PublicNavigationResource::collection($items));
    }
}
