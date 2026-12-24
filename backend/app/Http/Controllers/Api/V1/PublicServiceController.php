<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceResource;
use App\Http\Responses\ApiResponse;
use App\Models\Service;
use Illuminate\Http\JsonResponse;

class PublicServiceController extends Controller
{
    public function index(): JsonResponse
    {
        $services = Service::query()
            ->visible()
            ->with(['featuredImage', 'categories'])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ApiResponse::success(ServiceResource::collection($services));
    }

    public function show(string $slug): JsonResponse
    {
        $service = Service::query()
            ->visible()
            ->where('slug', $slug)
            ->with(['featuredImage', 'categories'])
            ->firstOrFail();

        return ApiResponse::success(new ServiceResource($service));
    }
}
