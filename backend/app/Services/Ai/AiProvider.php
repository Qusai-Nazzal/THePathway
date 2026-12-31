<?php

namespace App\Services\Ai;

interface AiProvider
{
    /**
     * Whether usable provider credentials are configured.
     */
    public function isConfigured(): bool;

    /**
     * Send a chat completion request and return the assistant's text content.
     *
     * @param  array<int, array{role: string, content: string}>  $messages
     *
     * @throws AiProviderException With a safe, application-level message.
     */
    public function complete(array $messages): string;
}
