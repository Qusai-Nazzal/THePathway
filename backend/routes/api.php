<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\PublicPageController;
use App\Http\Controllers\Api\V1\PublicPostController;
use App\Http\Controllers\Api\V1\PublicServiceController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Responses\ApiResponse;
use Illuminate\Support\Facades\Route;

// Public routes.
Route::get('/health', fn () => ApiResponse::success(['status' => 'ok']))->name('api.health');

// Public content routes.
Route::get('/pages/{slug}', [PublicPageController::class, 'show'])->name('pages.show');
Route::get('/services', [PublicServiceController::class, 'index'])->name('services.index');
Route::get('/services/{slug}', [PublicServiceController::class, 'show'])->name('services.show');
Route::get('/posts', [PublicPostController::class, 'index'])->name('posts.index');
Route::get('/posts/{slug}', [PublicPostController::class, 'show'])->name('posts.show');

// Authentication routes.
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:login')
    ->name('auth.login');

// Authenticated dashboard routes.
Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
    Route::get('/auth/me', [AuthController::class, 'me'])->name('auth.me');
});

// Admin-only routes.
Route::middleware(['auth:sanctum', 'can:users.manage'])
    ->prefix('users')
    ->group(function (): void {
        Route::get('/', [UserController::class, 'index'])->name('users.index');
        Route::patch('/{user}/role', [UserController::class, 'updateRole'])->name('users.update-role');
    });
