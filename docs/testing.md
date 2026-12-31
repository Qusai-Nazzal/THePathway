# Testing and quality assurance

## Backend test suite (PHPUnit)

Run from `backend/`:

```powershell
php artisan test
vendor/bin/pint --dirty --format agent
```

The suite (131 tests at the time of writing — re-run to confirm the live
count) uses in-memory SQLite (`phpunit.xml`) with `RefreshDatabase`; the
development MySQL database is never touched. `Storage::fake('public')` is
used for media tests; **no test makes real network or AI-provider calls**
(provider traffic is faked with `Http::fake()`).

| Test file(s) | Coverage |
| --- | --- |
| `ApiFoundationTest` | Health envelope, login success/failure/throttling, `/auth/me`, logout token revocation, role abilities, user listing/role safeguards |
| `BackendIntegrationTest` | Error-envelope behaviour for unknown routes/methods; unauthenticated rejection across dashboard listings |
| `CmsPagesApiTest` | Page CRUD, draft persistence, slug uniqueness, publish/archive visibility + timestamps, status filtering, delete-preserves-media, listing omits `body` |
| `CmsPostsApiTest` | Post CRUD, category sync (incl. invalid IDs), publish/archive authorization, search/category/status filters, pagination, delete pivots |
| `CmsServicesCategoriesApiTest` | Service CRUD/visibility/categories, category CRUD + slug uniqueness, search/filter/pagination, visibility endpoint, featured-image preservation, delete-detach behaviour |
| `ContactInquiryApiTest` | Public submission (+ admin-field injection resistance), validation, throttling, dashboard auth, search without message matching, summary omission of message/notes, status updates + handler assignment, deletion |
| `MediaLibraryApiTest` | Upload (uploader/server fields, safe generated filenames), invalid MIME/executable rejection, oversized rejection, listing/search/filter/sort/pagination, referenced-delete 403, unreferenced delete removes file, unauthenticated rejection |
| `SettingsNavigationApiTest` | Settings catalogue enforcement (unknown keys, formats, public-only exposure), editor denial, navigation CRUD, location filtering, unsafe-URL rejection, public navigation shape |
| `DashboardOverviewApiTest` | Overview counts, empty-database zeros, recent-content ordering and field minimization, restricted-data non-leakage |
| `UserManagementApiTest` | Admin list/search/filter/pagination, editor denial everywhere, create validation (duplicate email, role, password), hashing + non-disclosure, update + password change login effect, self-protection, delete |
| `AiAssistantApiTest` | Disabled configuration, status without secrets, 401/editor-403, validation matrix, sanitized structured generation, rewrite + SEO success, provider 401/429/500 mapping, malformed/empty responses, per-user rate limiting |
| `DemoSeederTest` | Demo seeder creates both roles with working credentials, realistic content counts/relationships, full idempotency across repeated runs, existing passwords never overwritten |
| `PublicContentApiTest`, `DatabaseArchitectureTest` | Public content visibility rules and schema/architecture invariants |

## Frontend checks

```powershell
cd frontend
npm run lint    # ESLint (0 errors expected)
npm run build   # Next.js production build — all routes must compile
```

There is no frontend unit-test runner in this project (by design — no extra
test dependencies were introduced). Frontend behaviour is verified by
lint/build plus the live browser workflows below.

## Browser / integration verification performed during development

Each phase was verified against the real local stack (Laravel + Next.js
production build, authenticated dashboard flows via curl-operated browser
requests and page HTML):

- Login/logout, HttpOnly cookie attributes, unauthenticated redirects,
  cross-origin rejection (403).
- Pages: create draft → publish (public API 404 → 200) → archive → hidden.
- Posts/Categories: category create → post assign → publish → Insights
  listing/detail render (injected `<script>` stripped by the public
  sanitizer) → edit reflected publicly.
- Services: create visible → public listing/detail → hide (disappears,
  detail 404) → show again.
- Media: real image upload through the Next proxy (UUID path, measured
  dimensions), search, delete-referenced 403, delete-unreferenced removes
  the stored file.
- Inquiries: public submission → inbox → status transitions persisted →
  notes private → delete; public list attempts 401.
- Settings/Navigation: footer text appeared on the homepage; header/footer
  nav items created/edited/deleted reflected publicly.
- Users: temp editor created/searched/edited; editor login denied from
  user management (API 403, no data rendered); self-delete 403.
- AI: disabled state without credentials; full generation/rewrite/SEO
  round-trips against a local OpenAI-compatible **stub** (no paid provider
  was ever called).
- Public regression: all public routes 200, unknown route true-404 with
  the custom page, graceful fallbacks when the API is unavailable.

## Known testing limitations

- No automated browser/E2E runner (no Playwright/Cypress); flows above were
  executed manually/scripted against the local stack per phase.
- No live-provider AI test (requires a real key — see
  [ai-assistant.md](ai-assistant.md)).
- Frontend has no component/unit tests; lint + build + live checks are the
  gates.
- Visual/responsive checks were done via live markup and responsive
  classes rather than device screenshot suites.
