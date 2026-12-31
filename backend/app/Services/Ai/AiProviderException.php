<?php

namespace App\Services\Ai;

use RuntimeException;

class AiProviderException extends RuntimeException
{
    public const CODE_NOT_CONFIGURED = 'not_configured';

    public const CODE_TIMEOUT = 'timeout';

    public const CODE_CONNECTION = 'connection';

    public const CODE_INVALID_KEY = 'invalid_key';

    public const CODE_RATE_LIMITED = 'rate_limited';

    public const CODE_PROVIDER_ERROR = 'provider_error';

    public const CODE_INVALID_RESPONSE = 'invalid_response';

    public const CODE_EMPTY_RESPONSE = 'empty_response';

    public function __construct(
        public readonly string $errorCode,
        string $message,
    ) {
        parent::__construct($message);
    }
}
