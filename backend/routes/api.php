<?php

use App\Http\Controllers\Api\V1\Admin\AiAssistantController;
use App\Http\Controllers\Api\V1\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\V1\Admin\InquiryController as AdminInquiryController;
use App\Http\Controllers\Api\V1\Admin\MediaController as AdminMediaController;
use App\Http\Controllers\Api\V1\Admin\NavigationItemController as AdminNavigationItemController;
use App\Http\Controllers\Api\V1\Admin\PageController as AdminPageController;
use App\Http\Controllers\Api\V1\Admin\PostController as AdminPostController;
use App\Http\Controllers\Api\V1\Admin\ServiceController as AdminServiceController;
use App\Http\Controllers\Api\V1\Admin\SettingController as AdminSettingController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ContactController;
use App\Http\Controllers\Api\V1\DashboardOverviewController;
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

    // Dashboard overview (read-only CMS summary).
    Route::get('/dashboard/overview', [DashboardOverviewController::class, '__invoke'])->name('dashboard.overview');
});

// Admin (dashboard) inquiry routes; authorization is enforced by policy.
Route::middleware('auth:sanctum')
    ->prefix('admin')
    ->group(function (): void {
        Route::get('/inquiries', [AdminInquiryController::class, 'index'])->name('admin.inquiries.index');
        Route::get('/inquiries/{inquiry}', [AdminInquiryController::class, 'show'])->name('admin.inquiries.show');
        Route::patch('/inquiries/{inquiry}', [AdminInquiryController::class, 'update'])->name('admin.inquiries.update');
        Route::delete('/inquiries/{inquiry}', [AdminInquiryController::class, 'destroy'])->name('admin.inquiries.destroy');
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

// Dashboard content management routes; authorization is enforced by policy.
Route::middleware('auth:sanctum')
    ->prefix('admin')
    ->group(function (): void {
        Route::get('/pages', [AdminPageController::class, 'index'])->name('admin.pages.index');
        Route::post('/pages', [AdminPageController::class, 'store'])->name('admin.pages.store');
        Route::get('/pages/{page}', [AdminPageController::class, 'show'])->name('admin.pages.show');
        Route::put('/pages/{page}', [AdminPageController::class, 'update'])->name('admin.pages.update');
        Route::delete('/pages/{page}', [AdminPageController::class, 'destroy'])->name('admin.pages.destroy');
        Route::post('/pages/{page}/publish', [AdminPageController::class, 'publish'])->name('admin.pages.publish');
        Route::post('/pages/{page}/archive', [AdminPageController::class, 'archive'])->name('admin.pages.archive');

        Route::get('/posts', [AdminPostController::class, 'index'])->name('admin.posts.index');
        Route::post('/posts', [AdminPostController::class, 'store'])->name('admin.posts.store');
        Route::get('/posts/{post}', [AdminPostController::class, 'show'])->name('admin.posts.show');
        Route::put('/posts/{post}', [AdminPostController::class, 'update'])->name('admin.posts.update');
        Route::delete('/posts/{post}', [AdminPostController::class, 'destroy'])->name('admin.posts.destroy');
        Route::post('/posts/{post}/publish', [AdminPostController::class, 'publish'])->name('admin.posts.publish');
        Route::post('/posts/{post}/archive', [AdminPostController::class, 'archive'])->name('admin.posts.archive');

        Route::get('/services', [AdminServiceController::class, 'index'])->name('admin.services.index');
        Route::post('/services', [AdminServiceController::class, 'store'])->name('admin.services.store');
        Route::get('/services/{service}', [AdminServiceController::class, 'show'])->name('admin.services.show');
        Route::put('/services/{service}', [AdminServiceController::class, 'update'])->name('admin.services.update');
        Route::delete('/services/{service}', [AdminServiceController::class, 'destroy'])->name('admin.services.destroy');
        Route::post('/services/{service}/visibility', [AdminServiceController::class, 'updateVisibility'])->name('admin.services.visibility');

        Route::get('/categories', [AdminCategoryController::class, 'index'])->name('admin.categories.index');
        Route::post('/categories', [AdminCategoryController::class, 'store'])->name('admin.categories.store');
        Route::get('/categories/{category}', [AdminCategoryController::class, 'show'])->name('admin.categories.show');
        Route::put('/categories/{category}', [AdminCategoryController::class, 'update'])->name('admin.categories.update');
        Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy'])->name('admin.categories.destroy');
    });

// Admin-only AI assistant routes.
Route::middleware(['auth:sanctum', 'can:ai.use', 'throttle:ai'])
    ->prefix('admin/ai')
    ->group(function (): void {
        Route::get('/status', [AiAssistantController::class, 'status'])->name('admin.ai.status');
        Route::post('/generate', [AiAssistantController::class, 'generate'])->name('admin.ai.generate');
    });

// Admin-only routes.
Route::middleware(['auth:sanctum', 'can:users.manage'])
    ->prefix('users')
    ->group(function (): void {
        Route::get('/', [UserController::class, 'index'])->name('users.index');
        Route::post('/', [UserController::class, 'store'])->name('users.store');
        Route::put('/{user}', [UserController::class, 'update'])->name('users.update');
        Route::delete('/{user}', [UserController::class, 'destroy'])->name('users.destroy');
        Route::patch('/{user}/role', [UserController::class, 'updateRole'])->name('users.update-role');
    });
