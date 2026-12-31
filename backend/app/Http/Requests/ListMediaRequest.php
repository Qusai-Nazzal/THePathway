<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ListMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:255'],
            'mime_type' => ['nullable', 'string', Rule::in(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])],
            'sort' => ['nullable', 'string', Rule::in(['newest', 'oldest', 'name', 'largest', 'smallest'])],
        ];
    }
}
