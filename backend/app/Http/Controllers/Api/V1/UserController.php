<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\ListUsersRequest;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Requests\UpdateUserRoleRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class UserController extends Controller
{
    private const DEFAULT_PER_PAGE = 15;

    private const MAX_PER_PAGE = 50;

    public function index(ListUsersRequest $request): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        $filters = $request->validated();
        $perPage = isset($filters['per_page'])
            ? min((int) $filters['per_page'], self::MAX_PER_PAGE)
            : self::DEFAULT_PER_PAGE;

        $users = User::query()
            ->when($filters['search'] ?? null, function (Builder $query, string $search): Builder {
                $term = '%'.addcslashes($search, '%_\\').'%';

                return $query->where(function (Builder $query) use ($term): Builder {
                    return $query
                        ->where('name', 'like', $term)
                        ->orWhere('email', 'like', $term);
                });
            })
            ->when($filters['role'] ?? null, fn (Builder $query, string $role): Builder => $query->where('role', $role))
            ->orderBy('id')
            ->paginate($perPage);

        return ApiResponse::success(UserResource::collection($users->items()), meta: [
            'current_page' => $users->currentPage(),
            'per_page' => $users->perPage(),
            'total' => $users->total(),
            'last_page' => $users->lastPage(),
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        Gate::authorize('create', User::class);

        $user = User::create($request->validated());

        return ApiResponse::success(new UserResource($user), 'User created successfully.', 201);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        Gate::authorize('update', $user);

        $validated = $request->validated();

        if (! empty($validated['password'])) {
            $user->update($validated);

            // Force re-authentication everywhere with the old password.
            $user->tokens()->delete();
        } else {
            unset($validated['password']);
            $user->update($validated);
        }

        return ApiResponse::success(new UserResource($user->fresh()), 'User updated successfully.');
    }

    public function destroy(User $user): JsonResponse
    {
        Gate::authorize('delete', $user);

        if ($user->isAdmin() && User::where('role', User::ROLE_ADMIN)->count() <= 1) {
            throw new AuthorizationException('The last administrator account cannot be deleted.');
        }

        $user->tokens()->delete();
        $user->delete();

        return ApiResponse::success([], 'User deleted successfully.');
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
