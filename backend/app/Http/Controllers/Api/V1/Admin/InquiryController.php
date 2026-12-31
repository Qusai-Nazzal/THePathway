<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListInquiriesRequest;
use App\Http\Requests\UpdateInquiryRequest;
use App\Http\Resources\InquiryResource;
use App\Http\Resources\InquirySummaryResource;
use App\Http\Responses\ApiResponse;
use App\Models\Inquiry;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class InquiryController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListInquiriesRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', Inquiry::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $inquiries = Inquiry::query()
            ->when($filters['status'] ?? null, fn (Builder $query, string $status): Builder => $query->where('status', $status))
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where(function (Builder $query) use ($term): Builder {
                    return $query
                        ->where('name', 'like', $term)
                        ->orWhere('email', 'like', $term)
                        ->orWhere('subject', 'like', $term);
                });
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return ApiResponse::success(InquirySummaryResource::collection($inquiries->items()), meta: [
            'current_page' => $inquiries->currentPage(),
            'per_page' => $inquiries->perPage(),
            'total' => $inquiries->total(),
            'last_page' => $inquiries->lastPage(),
        ]);
    }

    public function show(Inquiry $inquiry): JsonResponse
    {
        Gate::authorize('view', $inquiry);

        return ApiResponse::success(new InquiryResource($inquiry->load('handler')));
    }

    public function update(UpdateInquiryRequest $request, Inquiry $inquiry): JsonResponse
    {
        Gate::authorize('update', $inquiry);

        $inquiry->update(array_merge($request->validated(), [
            'handled_by' => $request->user()->id,
            'handled_at' => now(),
        ]));

        return ApiResponse::success(new InquiryResource($inquiry->fresh()->load('handler')), 'Inquiry updated successfully.');
    }

    public function destroy(Inquiry $inquiry): JsonResponse
    {
        Gate::authorize('delete', $inquiry);

        $inquiry->delete();

        return ApiResponse::success([], 'Inquiry deleted successfully.');
    }
}
