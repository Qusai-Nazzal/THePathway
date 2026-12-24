<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateUserRoleRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        $users = User::query()->orderBy('id')->get();

        return ApiResponse::success(UserResource::collection($users));
    }

    public function updateRole(UpdateUserRoleRequest $request, User $user): JsonResponse
    {
        Gate::authorize('updateRole', $user);

        $user->update([
            'role' => $request->validated('role'),
        ]);

        return ApiResponse::success(new UserResource($user), 'User role updated successfully.');
    }
}
