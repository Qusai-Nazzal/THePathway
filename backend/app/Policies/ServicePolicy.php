<?php

namespace App\Policies;

use App\Models\Service;
use App\Models\User;

class ServicePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('dashboard.access');
    }

    public function view(User $user, Service $service): bool
    {
        return $user->can('dashboard.access');
    }

    public function create(User $user): bool
    {
        return $user->can('content.create');
    }

    public function update(User $user, Service $service): bool
    {
        return $user->can('content.update');
    }

    public function delete(User $user, Service $service): bool
    {
        return $user->can('content.update');
    }
}
