<?php

namespace App\Policies;

use App\Models\Page;
use App\Models\User;

class PagePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('dashboard.access');
    }

    public function view(User $user, Page $page): bool
    {
        return $user->can('dashboard.access');
    }

    public function create(User $user): bool
    {
        return $user->can('content.create');
    }

    public function update(User $user, Page $page): bool
    {
        return $user->can('content.update');
    }

    public function delete(User $user, Page $page): bool
    {
        return $user->can('content.update');
    }

    public function publish(User $user, Page $page): bool
    {
        return $user->can('content.publish');
    }

    public function archive(User $user, Page $page): bool
    {
        return $user->can('content.archive');
    }
}
