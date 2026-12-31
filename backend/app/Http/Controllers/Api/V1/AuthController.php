<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * @var array<int, string>
     */
    private const ABILITIES = [
        'dashboard.access',
        'content.create',
        'content.update',
        'content.publish',
        'content.archive',
        'categories.manage',
        'media.manage',
        'inquiries.view',
        'inquiries.update',
        'users.manage',
        'settings.manage',
        'navigation.manage',
        'ai.use',
    ];

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            return ApiResponse::error('Invalid credentials.', [
                'email' => ['The provided credentials are incorrect.'],
            ], 401);
        }

        return ApiResponse::success([
            'user' => new UserResource($user),
            'access_token' => $user->createToken('api')->plainTextToken,
            'token_type' => 'Bearer',
            'abilities' => $this->abilitiesFor($user),
        ], 'Logged in successfully.');
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();

        if ($token && method_exists($token, 'delete')) {
            $token->delete();
        }

        return ApiResponse::success([], 'Logged out successfully.');
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success([
            'user' => new UserResource($request->user()),
            'abilities' => $this->abilitiesFor($request->user()),
        ]);
    }

    /**
     * @return array<int, string>
     */
    private function abilitiesFor(User $user): array
    {
        return collect(self::ABILITIES)
            ->filter(fn (string $ability): bool => $user->can($ability))
            ->values()
            ->all();
    }
}
