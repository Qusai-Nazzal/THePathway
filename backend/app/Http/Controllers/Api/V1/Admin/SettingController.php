<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateSettingsRequest;
use App\Http\Resources\SettingResource;
use App\Http\Responses\ApiResponse;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('settings.manage');

        $settings = Setting::query()
            ->whereIn('key', array_keys((array) config('settings.keys', [])))
            ->orderBy('group')
            ->orderBy('key')
            ->get();

        return ApiResponse::success(SettingResource::collection($settings));
    }

    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        Gate::authorize('settings.manage');

        $catalog = (array) config('settings.keys', []);
        $values = $request->validated('settings');

        DB::transaction(function () use ($catalog, $values): void {
            foreach ($values as $key => $value) {
                Setting::updateOrCreate(
                    ['key' => $key],
                    ['value' => $value, 'group' => $catalog[$key]['group'] ?? null]
                );
            }
        });

        $settings = Setting::query()
            ->whereIn('key', array_keys($values))
            ->orderBy('key')
            ->get();

        return ApiResponse::success(SettingResource::collection($settings), 'Settings updated successfully.');
    }
}
