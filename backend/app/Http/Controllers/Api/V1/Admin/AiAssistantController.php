<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AiGenerateRequest;
use App\Http\Responses\ApiResponse;
use App\Services\Ai\AiAssistantService;
use App\Services\Ai\AiProvider;
use App\Services\Ai\AiProviderException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class AiAssistantController extends Controller
{
    public function __construct(
        private readonly AiAssistantService $assistant,
        private readonly AiProvider $provider,
    ) {}

    public function status(): JsonResponse
    {
        Gate::authorize('ai.use');

        return ApiResponse::success([
            'configured' => $this->provider->isConfigured(),
            'operations' => AiAssistantService::OPERATIONS,
        ], 'AI status retrieved successfully.');
    }

    public function generate(AiGenerateRequest $request): JsonResponse
    {
        Gate::authorize('ai.use');

        if (! $this->provider->isConfigured()) {
            return ApiResponse::error(
                'The AI assistant is not configured. An administrator must set AI_API_KEY on the server before it can be used.',
                ['ai' => ['The AI assistant is not configured.']],
                503,
            );
        }

        try {
            $result = $this->assistant->run($request->validated());
        } catch (AiProviderException $exception) {
            $status = match ($exception->errorCode) {
                AiProviderException::CODE_RATE_LIMITED => 429,
                AiProviderException::CODE_NOT_CONFIGURED => 503,
                default => 502,
            };

            return ApiResponse::error($exception->getMessage(), [
                'ai' => [$exception->getMessage()],
            ], $status);
        }

        return ApiResponse::success($result, 'AI content generated successfully.');
    }
}
