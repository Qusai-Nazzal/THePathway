<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNavigationItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('navigation.manage') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'label' => ['required', 'string', 'max:255'],
            'url' => ['required', 'string', 'max:2048', $this->safeUrl()],
            'location' => ['required', 'string', Rule::in(['header', 'footer'])],
            'sort_order' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'is_active' => ['sometimes', 'nullable', 'boolean'],
            'open_in_new_tab' => ['sometimes', 'nullable', 'boolean'],
        ];
    }

    private function safeUrl(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if (! is_string($value) || preg_match('/\s/', $value)) {
                $fail('The url field must be a safe relative path or an http(s) URL.');

                return;
            }

            if (str_starts_with($value, '/')) {
                if (str_starts_with($value, '//')) {
                    $fail('The url field must be a safe relative path or an http(s) URL.');
                }

                return;
            }

            $scheme = strtolower((string) parse_url($value, PHP_URL_SCHEME));
            $host = parse_url($value, PHP_URL_HOST);

            if (! in_array($scheme, ['http', 'https'], true) || ! is_string($host) || $host === '') {
                $fail('The url field must be a safe relative path or an http(s) URL.');
            }
        };
    }
}
