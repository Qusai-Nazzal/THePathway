<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('login', function (Request $request): Limit {
            return Limit::perMinute(5)->by(
                strtolower((string) $request->input('email')).'|'.$request->ip()
            );
        });

        RateLimiter::for('contact', fn (Request $request): Limit => Limit::perMinute(10)->by($request->ip()));

        Gate::define('dashboard.access', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('content.create', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('content.update', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('content.publish', fn (User $user): bool => $user->isAdmin());
        Gate::define('content.archive', fn (User $user): bool => $user->isAdmin());
        Gate::define('categories.manage', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('media.manage', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('inquiries.view', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('inquiries.update', fn (User $user): bool => $user->isAdmin() || $user->isEditor());
        Gate::define('users.manage', fn (User $user): bool => $user->isAdmin());
        Gate::define('settings.manage', fn (User $user): bool => $user->isAdmin());
        Gate::define('navigation.manage', fn (User $user): bool => $user->isAdmin());
    }
}
