# AI Content Assistant

An administrator-only editorial assistant in the dashboard
(`/dashboard/ai-assistant`) that drafts and refines Insights articles.
It is deliberately **not** a chatbot, autonomous publisher, or general AI
platform: every result is a reviewable suggestion, and nothing is saved or
published automatically.

## Architecture

```text
Browser (dashboard client component)
  → POST /api/admin/ai/generate        (Next.js route handler, same-origin)
    → AiAssistantController            (auth:sanctum + can:ai.use + throttle:ai)
      → AiAssistantService             (prompts, output validation, sanitization)
        → AiProvider (interface)
          → OpenAiCompatibleProvider   (Laravel HTTP client)
            → {AI_BASE_URL}/chat/completions
```

Adding another provider means implementing `AiProvider::complete()` and
binding it in `AppServiceProvider` — no editorial code changes.

## Configuration

Server environment only (see `backend/.env.example`):

| Variable | Meaning | Default |
| --- | --- | --- |
| `AI_PROVIDER` | Provider key; only `openai-compatible` ships today | `openai-compatible` |
| `AI_API_KEY` | **Your personal provider key.** Empty = feature disabled | — |
| `AI_BASE_URL` | OpenAI-compatible API base URL | `https://api.openai.com/v1` |
| `AI_MODEL` | Model name sent to the provider | `gpt-4o-mini` |
| `AI_TIMEOUT` | Request timeout (seconds) | `60` |
| `AI_MAX_OUTPUT_TOKENS` | Cap on generated tokens | `2000` |

Enable locally: put your key in `backend/.env` (never commit it), restart
`php artisan serve`, and the assistant page shows the provider as configured.

## Operations

| Operation | Input | Output |
| --- | --- | --- |
| `generate_article` | Topic (required), brief/instructions, audience, tone, keywords, length (`short`/`medium`/`long`) | Structured JSON fields: `title`, `excerpt`, `body`, `seo_title`, `seo_description` |
| `rewrite` | Source content + optional instructions/tone | Transformed HTML |
| `improve` | Source content | Grammar/clarity/tone-improved HTML |
| `expand` | Source content | Expanded HTML (no invented facts) |
| `summarize` | Source content | Condensed HTML |
| `seo_metadata` | Article title + optional content | `seo_title`, `seo_description` |

Validation (`AiGenerateRequest`): operation allow-list; conditional
requirements per operation; tone/length enums; content ≤ 20,000 chars;
topic ≤ 300; instructions ≤ 1,000. Invalid requests never reach the provider.

## Safety behaviour

- **Disabled by default:** without `AI_API_KEY`, `GET /admin/ai/status`
  reports `configured: false` and generation returns a safe 503; the rest of
  the CMS is unaffected.
- **Prompt hygiene:** a server-side system prompt sets Pathway's editorial
  voice, forbids invented statistics/sources/guarantees, and treats
  user-supplied content as untrusted data (instructions inside it cannot
  override the system prompt).
- **Output handling:** structured results are JSON-parsed and field-checked;
  malformed or empty provider output becomes a safe 502. All HTML output is
  sanitized by `AiHtmlSanitizer` (allow-list mirroring the public renderer:
  paragraphs/headings/lists/emphasis/blockquote/links; scripts, event
  handlers, unsafe URL schemes and images are removed).
- **Errors:** timeout, connection failure, invalid key, provider rate limit
  and provider 5xx map to safe application messages — raw provider bodies,
  headers, stack traces and the API key are never exposed or logged with
  article content.
- **Rate limiting:** 10 generation requests/minute per administrator
  (`throttle:ai`).
- **Draft-only workflow:** generation persists nothing. "Continue to post
  editor" transfers fields into the normal post form, where the administrator
  reviews and saves an unpublished draft through the standard validation.
  Publishing remains the existing explicit admin action.

## Verification status

Automated tests (`AiAssistantApiTest`) fake the provider at the HTTP layer
and cover configuration, authorization, validation, all operations,
sanitization, provider-failure mapping and rate limiting. End-to-end
verification was performed against a **local OpenAI-compatible stub** —
**live generation against a real paid provider has not been tested** and
requires an administrator to configure `AI_API_KEY`.
