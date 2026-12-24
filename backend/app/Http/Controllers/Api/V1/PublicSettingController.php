<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Responses\ApiResponse;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;

class PublicSettingController extends Controller
{
    public function show(): JsonResponse
    {
        $catalog = (array) config('settings.keys', []);
        $publicKeys = array_keys(array_filter(
            $catalog,
            fn (array $definition): bool => (bool) ($definition['public'] ?? false)
        ));

        $values = Setting::query()
            ->whereIn('key', $publicKeys)
            ->pluck('value', 'key');

        $data = [];

        foreach ($publicKeys as $key) {
            if ($values->has($key)) {
                $data[$key] = $values->get($key);
            }
        }

        return ApiResponse::success($data);
    }
}
