<?php

return [

    /*
    |--------------------------------------------------------------------------
    | AI Content Assistant
    |--------------------------------------------------------------------------
    |
    | The assistant talks to any OpenAI-compatible chat-completions API.
    | Configure the provider through environment variables only — never commit
    | a real API key. When AI_API_KEY is empty the feature is disabled and
    | the CMS continues to work normally.
    |
    */

    'provider' => env('AI_PROVIDER', 'openai-compatible'),

    'api_key' => env('AI_API_KEY'),

    'base_url' => rtrim((string) env('AI_BASE_URL', 'https://api.openai.com/v1'), '/'),

    'model' => env('AI_MODEL', 'gpt-4o-mini'),

    'timeout' => (int) env('AI_TIMEOUT', 60),

    'max_output_tokens' => (int) env('AI_MAX_OUTPUT_TOKENS', 2000),

];
