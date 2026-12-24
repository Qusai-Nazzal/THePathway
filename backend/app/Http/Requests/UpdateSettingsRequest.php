<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('settings.manage') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $rules = [
            'settings' => ['required', 'array', 'min:1'],
        ];

        foreach ((array) config('settings.keys', []) as $key => $definition) {
            $typeRules = [
                'sometimes',
                'nullable',
                'string',
                'max:'.($definition['max'] ?? 255),
            ];

            if (($definition['type'] ?? 'string') === 'email') {
                $typeRules[] = 'email';
            }

            $rules["settings.{$key}"] = $typeRules;
        }

        return $rules;
    }

    public function withValidator(Validator $validator): void
    {
        $catalog = (array) config('settings.keys', []);

        $validator->after(function (Validator $validator) use ($catalog): void {
            foreach (array_keys((array) $this->input('settings', [])) as $key) {
                if (! array_key_exists($key, $catalog)) {
                    $validator->errors()->add("settings.{$key}", "The {$key} setting is not an approved setting.");
                }
            }
        });
    }
}
