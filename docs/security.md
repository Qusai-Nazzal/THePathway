# Security considerations

This document describes protections **actually implemented** in the current
codebase, then lists future hardening recommendations separately. Claims here
were verified against the implementation during the Phase 4.10 audit and
Phase 5 integration.

## Implemented protections

**Authentication**
- Email/password login via Sanctum; passwords hashed with Laravel's `hashed`
  cast (bcrypt). Login throttled to 5/min per email+IP with a generic failure
  message (no account enumeration).
- Logout revokes the current token; administrator password changes revoke
  *all* of that user's tokens.

**Session/token boundary (frontend)**
- The Sanctum bearer token exists only in an `HttpOnly`, `SameSite=Lax`
  cookie (Secure in production, 30-day Max-Age), read exclusively by
  Next.js server code. It never appears in browser JavaScript, HTML, props,
  `localStorage`/`sessionStorage`, or logs.
- State-changing Next.js proxy routes additionally enforce same-origin
  (`Origin` host must match `Host`) to blunt CSRF from other sites.
- The Next.js proxy gives an optimistic redirect for unauthenticated
  dashboard visits; authoritative validation is always the server-side
  `GET /auth/me` call.

**Authorization**
- Every CMS endpoint requires authentication; Laravel Gates per capability
  plus resource Policies per object (`PagePolicy`, `PostPolicy`,
  `ServicePolicy`, `CategoryPolicy`, `MediaPolicy`, `InquiryPolicy`,
  `UserPolicy`). Route middleware (`can:…`) and in-controller
  `Gate::authorize` calls layer independently.
- Editors cannot publish/archive content, manage settings/navigation/users,
  or use the AI assistant. Admins cannot change their own role or delete
  their own account; the last administrator cannot be deleted.
- Client-supplied `status`, `published_at`, authorship, handler and similar
  ownership fields are ignored/overwritten server-side everywhere.

**Input validation**
- Dedicated Form Requests per operation: enums for status/role/location/
  operation, slug `alpha_dash` + uniqueness (with self-ignore on update),
  email formats, length caps, confirmed-password rules.
- Navigation URLs are validated server-side: relative paths or http(s) only;
  protocol-relative and `javascript:` style URLs are rejected.
- Search terms escape `LIKE` wildcards (`%`, `_`, `\`).

**Media uploads**
- Image-only validation (real image check + MIME allow-list:
  JPEG/PNG/WebP/GIF), 10 MB maximum, generated UUID filenames with
  MIME-derived extensions, client filename reduced to `basename()` for
  display only. Files live on the `public` disk under date folders; API
  responses contain URLs, never filesystem paths.
- Referenced media cannot be deleted (application 403 + FK `restrictOnDelete`).

**Privacy boundaries**
- Public endpoints expose only published/visible content; drafts and hidden
  items return 404.
- Inquiry listing responses use a summary resource (160-char preview, no
  full message, no internal notes); search never matches message bodies.
- Internal settings keys (`public: false`) are excluded from the public
  settings endpoint; internal notes never appear in public responses.
- API resources never expose password hashes, tokens, or `remember_token`.

**AI assistant**
- Admin-only gate + 10/min/user rate limit + input caps; provider key lives
  only in server env config; provider errors are mapped to safe messages;
  generated HTML is sanitized against an allow-list; prompts treat supplied
  content as untrusted data. See [ai-assistant.md](ai-assistant.md).

**Configuration hygiene**
- `.env` files are git-ignored; `.env.example` files contain placeholders
  only (verified across full Git history during the publication audit).
  `NEXT_PUBLIC_*` variables carry no secrets.

## Recommendations for future hardening (not currently implemented)

- Set a finite Sanctum token expiration (`SANCTUM` config) if session
  lifetime policy requires server-side expiry rather than relying on cookie
  expiry + revocation.
- Consider a password policy beyond minimum length (breach lists, complexity)
  if the user base grows beyond a trusted internal team.
- Add rate limiting to email-bearing endpoints beyond login/contact as abuse
  patterns emerge; consider audit logging for administrative destructive
  actions.
- Serve uploaded media through signed or access-controlled routes if private
  assets are ever introduced (currently all media is public by design).
- Rotate any provider API key immediately if a server environment file is
  ever shared outside the project.
