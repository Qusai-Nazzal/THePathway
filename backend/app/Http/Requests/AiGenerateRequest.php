<?php

namespace App\Http\Requests;

use App\Services\Ai\AiAssistantService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AiGenerateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('ai.use') ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $operation = (string) $this->input('operation', '');

        return [
            'operation' => ['required', 'string', Rule::in(AiAssistantService::OPERATIONS)],
            'topic' => ['required_if:operation,generate_article', 'nullable', 'string', 'max:300'],
            'title' => ['required_if:operation,seo_metadata', 'nullable', 'string', 'max:255'],
            'content' => [
                Rule::requiredIf(in_array($operation, ['rewrite', 'improve', 'expand', 'summarize'], true)),
                'nullable', 'string', 'max:20000',
            ],
            'instructions' => ['nullable', 'string', 'max:1000'],
            'tone' => ['nullable', 'string', Rule::in(['professional', 'friendly', 'formal', 'encouraging', 'concise'])],
            'audience' => ['nullable', 'string', 'max:120'],
            'keywords' => ['nullable', 'string', 'max:255'],
            'length' => ['nullable', 'string', Rule::in(['short', 'medium', 'long'])],
        ];
    }
}
