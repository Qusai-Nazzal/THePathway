<?php

namespace App\Services\Ai;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class OpenAiCompatibleProvider implements AiProvider
{
    public function isConfigured(): bool
    {
        return ! empty(config('ai.api_key'))
            && (string) config('ai.provider') === 'openai-compatible';
    }

    public function complete(array $messages): string
    {
        if (! $this->isConfigured()) {
            throw new AiProviderException(
                AiProviderException::CODE_NOT_CONFIGURED,
                'The AI assistant is not configured.',
            );
        }

        try {
            $response = Http::withToken((string) config('ai.api_key'))
                ->connectTimeout(10)
                ->timeout(max(1, (int) config('ai.timeout', 60)))
                ->acceptJson()
                ->post(rtrim((string) config('ai.base_url'), '/').'/chat/completions', [
                    'model' => (string) config('ai.model'),
                    'messages' => $messages,
                    'max_tokens' => max(1, (int) config('ai.max_output_tokens', 2000)),
                    'temperature' => 0.7,
                ]);
        } catch (ConnectionException $exception) {
            $timedOut = $exception->getCode() === 28
                || str_contains(strtolower($exception->getMessage()), 'timed out');

            throw new AiProviderException(
                $timedOut ? AiProviderException::CODE_TIMEOUT : AiProviderException::CODE_CONNECTION,
                $timedOut
                    ? 'The AI request timed out. Please try again.'
                    : 'The AI service could not be reached. Please try again shortly.',
            );
        }

        if ($response->status() === 401 || $response->status() === 403) {
            throw new AiProviderException(
                AiProviderException::CODE_INVALID_KEY,
                'The AI provider rejected the configured credentials. Please check the server AI configuration.',
            );
        }

        if ($response->status() === 429) {
            throw new AiProviderException(
                AiProviderException::CODE_RATE_LIMITED,
                'The AI provider is rate limiting requests. Please wait a moment and try again.',
            );
        }

        if (! $response->successful()) {
            throw new AiProviderException(
                AiProviderException::CODE_PROVIDER_ERROR,
                'The AI provider returned an error. Please try again shortly.',
            );
        }

        $content = $response->json('choices.0.message.content');

        if (! is_string($content) || trim($content) === '') {
            throw new AiProviderException(
                AiProviderException::CODE_EMPTY_RESPONSE,
                'The AI provider returned an empty response. Please try again.',
            );
        }

        return $content;
    }
}
