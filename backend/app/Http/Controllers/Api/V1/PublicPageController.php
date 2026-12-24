<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\PageResource;
use App\Http\Responses\ApiResponse;
use App\Models\Page;
use Illuminate\Http\JsonResponse;

class PublicPageController extends Controller
{
    public function show(string $slug): JsonResponse
    {
        $page = Page::query()
            ->published()
            ->where('slug', $slug)
            ->with('featuredImage')
            ->firstOrFail();

        return ApiResponse::success(new PageResource($page));
    }
}
