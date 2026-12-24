<?php

use App\Http\Controllers\Api\V1\Admin\InquiryController as AdminInquiryController;
use App\Http\Controllers\Api\V1\Admin\MediaController as AdminMediaController;
use App\Http\Controllers\Api\V1\Admin\NavigationItemController as AdminNavigationItemController;
use App\Http\Controllers\Api\V1\Admin\SettingController as AdminSettingController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ContactController;
use App\Http\Controllers\Api\V1\PublicNavigationController;
use App\Http\Controllers\Api\V1\PublicPageController;
use App\Http\Controllers\Api\V1\PublicPostController;
use App\Http\Controllers\Api\V1\PublicServiceController;
use App\Http\Controllers\Api\V1\PublicSettingController;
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
Route::post('/contact', [ContactController::class, 'store'])
    ->middleware('throttle:contact')
    ->name('contact.store');
Route::get('/settings/public', [PublicSettingController::class, 'show'])->name('settings.public');
Route::get('/navigation', [PublicNavigationController::class, 'index'])->name('navigation.index');

// Authentication routes.
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:login')
    ->name('auth.login');

// Authenticated dashboard routes.
Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
    Route::get('/auth/me', [AuthController::class, 'me'])->name('auth.me');
});

// Admin (dashboard) inquiry routes; authorization is enforced by policy.
Route::middleware('auth:sanctum')
    ->prefix('admin')
    ->group(function (): void {
        Route::get('/inquiries', [AdminInquiryController::class, 'index'])->name('admin.inquiries.index');
        Route::get('/inquiries/{inquiry}', [AdminInquiryController::class, 'show'])->name('admin.inquiries.show');
        Route::patch('/inquiries/{inquiry}', [AdminInquiryController::class, 'update'])->name('admin.inquiries.update');
    });

// Admin-only website configuration routes.
Route::middleware(['auth:sanctum', 'can:settings.manage'])
    ->prefix('admin')
    ->group(function (): void {
        Route::get('/settings', [AdminSettingController::class, 'index'])->name('admin.settings.index');
        Route::put('/settings', [AdminSettingController::class, 'update'])->name('admin.settings.update');
    });

Route::middleware(['auth:sanctum', 'can:navigation.manage'])
    ->prefix('admin')
    ->group(function (): void {
        Route::get('/navigation', [AdminNavigationItemController::class, 'index'])->name('admin.navigation.index');
        Route::post('/navigation', [AdminNavigationItemController::class, 'store'])->name('admin.navigation.store');
        Route::put('/navigation/{navigationItem}', [AdminNavigationItemController::class, 'update'])->name('admin.navigation.update');
        Route::delete('/navigation/{navigationItem}', [AdminNavigationItemController::class, 'destroy'])->name('admin.navigation.destroy');
    });

// Dashboard media library routes (admin and editor).
Route::middleware(['auth:sanctum', 'can:media.manage'])
    ->prefix('admin')
    ->group(function (): void {
        Route::get('/media', [AdminMediaController::class, 'index'])->name('admin.media.index');
        Route::post('/media', [AdminMediaController::class, 'store'])->name('admin.media.store');
        Route::get('/media/{media}', [AdminMediaController::class, 'show'])->name('admin.media.show');
        Route::delete('/media/{media}', [AdminMediaController::class, 'destroy'])->name('admin.media.destroy');
    });

// Admin-only routes.
Route::middleware(['auth:sanctum', 'can:users.manage'])
    ->prefix('users')
    ->group(function (): void {
        Route::get('/', [UserController::class, 'index'])->name('users.index');
        Route::patch('/{user}/role', [UserController::class, 'updateRole'])->name('users.update-role');
    });
