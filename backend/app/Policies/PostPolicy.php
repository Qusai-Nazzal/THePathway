<?php

namespace App\Policies;

use App\Models\Post;
use App\Models\User;

class PostPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('dashboard.access');
    }

    public function view(User $user, Post $post): bool
    {
        return $user->can('dashboard.access');
    }

    public function create(User $user): bool
    {
        return $user->can('content.create');
    }

    public function update(User $user, Post $post): bool
    {
        return $user->can('content.update');
    }

    public function delete(User $user, Post $post): bool
    {
        return $user->can('content.update');
    }

    public function publish(User $user, Post $post): bool
    {
        return $user->can('content.publish');
    }

    public function archive(User $user, Post $post): bool
    {
        return $user->can('content.archive');
    }
}
