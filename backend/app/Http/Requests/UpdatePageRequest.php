<?php

namespace App\Http\Requests;

use App\Models\Page;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePageRequest extends FormRequest
{
    public function authorize(): bool
    {
        $page = $this->route('page');

        return $this->user() !== null
            && $page instanceof Page
            && $this->user()->can('update', $page);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $page = $this->route('page');

        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', 'alpha_dash', Rule::unique('pages', 'slug')->ignore($page instanceof Page ? $page->id : null)],
            'excerpt' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'body' => ['required', 'string'],
            'featured_image_id' => ['sometimes', 'nullable', 'integer', 'exists:media,id'],
            'seo_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'seo_description' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ];
    }
}
