# Limitations and future improvements

Honest record of what the current implementation does not do, and what could
be improved later. Items already implemented are **not** listed here.

## Legal/content review required before production

The Privacy Policy and Terms of Use pages contain bracketed
`[PLACEHOLDER]` items (retention period, privacy framework and rights,
hosting/processors, cookies, effective date, jurisdiction, legal identity).
These were deliberately left for the project owner and legal review during
development; they must be resolved with legal advice before any real
production launch. The pages are labelled as drafts on the site itself.

## Functional limitations

- **Sanctum tokens do not expire server-side** (`sanctum.expiration` is
  `null`); the 30-day HttpOnly cookie governs browser sessions, and tokens
  are revoked on logout and on administrator password changes.
- **AI generation requires configuration:** without `AI_API_KEY` the
  assistant is disabled (by design). Live generation was verified against
  fakes/stubs only, never a real paid provider.
- **AI HTML sanitization drops `<img>`/figures** from generated bodies
  (stricter than the public renderer). Featured images are managed through
  the media picker, not inline.
- **Rich-text editing** uses native browser formatting commands (deprecated
  but universally supported) plus an HTML-source mode; there is no
  selection-aware AI rewrite inside the editor — the assistant works on
  whole-value fields instead.
- **Media:** no cropping/editing, no thumbnails/variants, no alt-text
  editing after upload (no update endpoint), no bulk operations.
- **Categories** in editor/listing selectors load up to 500 records
  (defensive cap; taxonomy is far smaller in practice).
- **Services** have no draft state — they are simply visible or hidden.
- **Inquiries:** no email sending/reply from the CMS, no assignment
  workflow, no date-range filter.

## Platform/framework limitations

- With Next.js Cache Components/PPR, streamed dynamic not-found pages
  return transport 200 with the correct 404 UI and `noindex` (unknown
  static routes still return a true HTTP 404). This is a framework
  behaviour, documented since Phase 3.7.
- The login page's "already authenticated → dashboard" redirect is
  client-side (the page is prerendered), verified working in browsers.
- No frontend test runner; verification is lint + build + live flows.

## Suggested future improvements (not scheduled)

- Finite Sanctum token lifetime and/or refresh strategy if session policy
  tightens.
- Password breach-list checks and optional email verification flow.
- Audit log for destructive administrative actions.
- Scheduled publishing (`published_at` in the future already gates public
  visibility; a scheduler/notification would complete the feature).
- Media variants (responsive renditions) generated at upload time.
- A frontend E2E suite (e.g. Playwright) once the larger test
  infrastructure decision is taken.
