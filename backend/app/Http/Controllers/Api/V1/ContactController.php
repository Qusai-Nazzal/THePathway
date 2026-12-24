<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Http\Responses\ApiResponse;
use App\Models\Inquiry;
use Illuminate\Http\JsonResponse;

class ContactController extends Controller
{
    public function store(ContactRequest $request): JsonResponse
    {
        Inquiry::create(array_merge($request->validated(), [
            'status' => 'new',
        ]));

        return ApiResponse::success([], 'Thank you for contacting us. Your inquiry has been received.', 201);
    }
}
