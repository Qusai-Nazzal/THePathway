<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Inquiry;
use App\Models\Page;
use App\Models\Post;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class DashboardOverviewController extends Controller
{
    /**
     * Return aggregate overview statistics for the authenticated CMS user.
     *
     * Only authorised dashboard users (administrators and editors) may
     * access this endpoint. Counts are computed with database aggregates so
     * no content collections are loaded into memory. Recently updated
     * content returns only a small, safe projection of fields.
     */
    public function __invoke(): JsonResponse
    {
        Gate::authorize('dashboard.access');

        $pages = [
            'total' => Page::count(),
            'published' => Page::published()->count(),
            'draft' => Page::where('status', 'draft')->count(),
        ];

        $posts = [
            'total' => Post::count(),
            'published' => Post::published()->count(),
            'draft' => Post::where('status', 'draft')->count(),
        ];

        $services = [
            'total' => Service::count(),
            'visible' => Service::visible()->count(),
        ];

        $inquiries = [
            'new' => Inquiry::where('status', 'new')->count(),
            'in_progress' => Inquiry::where('status', 'in_progress')->count(),
            'responded' => Inquiry::where('status', 'responded')->count(),
        ];

        return ApiResponse::success([
            'content' => [
                'pages' => $pages,
                'posts' => $posts,
                'services' => $services,
            ],
            'inquiries' => $inquiries,
            'recent_content' => $this->recentContent(),
        ], 'Dashboard overview retrieved successfully.');
    }

    /**
     * Return the most recently updated pages and posts as a safe, limited
     * projection. Used for the dashboard "recent activity" listing.
     *
     * @return array<int, array<string, mixed>>
     */
    private function recentContent(): array
    {
        $limit = 5;

        $pages = Page::query()
            ->select(['id', 'title', 'slug', 'status', 'updated_at'])
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get()
            ->map(fn (Page $page) => [
                'type' => 'page',
                'id' => $page->id,
                'title' => $page->title,
                'slug' => $page->slug,
                'status' => $page->status,
                'updated_at' => $page->updated_at,
            ]);

        $posts = Post::query()
            ->select(['id', 'title', 'slug', 'status', 'updated_at'])
            ->orderByDesc('updated_at')
            ->limit($limit)
            ->get()
            ->map(fn (Post $post) => [
                'type' => 'post',
                'id' => $post->id,
                'title' => $post->title,
                'slug' => $post->slug,
                'status' => $post->status,
                'updated_at' => $post->updated_at,
            ]);

        return $pages
            ->concat($posts)
            ->sortByDesc('updated_at')
            ->take($limit)
            ->values()
            ->all();
    }
}
