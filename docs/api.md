# API documentation

Base path: `/api/v1`. All responses use the envelope
`{ success, message, data, meta? }`; errors use
`{ success: false, message, errors }` with the matching HTTP status
(401 unauthenticated, 403 forbidden, 404 not found, 422 validation,
429 throttled). Authenticated routes require `Authorization: Bearer <token>`
(Sanctum) — in the dashboard the token is attached server-side from the
HttpOnly cookie.

## Public endpoints

| Method & path | Auth | Purpose / parameters |
| --- | --- | --- |
| `GET /health` | Public | Service health check → `data.status = "ok"` |
| `GET /pages/{slug}` | Public | Published page by slug (also requires due `published_at`), else 404 |
| `GET /services` | Public | Visible services sorted by `sort_order` |
| `GET /services/{slug}` | Public | Visible service by slug, else 404 |
| `GET /posts` | Public | Published posts, newest first. Query: `page`, `per_page` (≤50), `category` (slug), `search` (title substring) |
| `GET /posts/{slug}` | Public | Published post by slug, else 404 |
| `POST /contact` | Public, throttled 10/min/IP | Submit inquiry: `{name, email, phone?, subject?, message}`. Admin fields in the payload are ignored; new inquiries start as `new`. Returns `201` with empty `data` |
| `GET /settings/public` | Public | Only settings whose catalogue definition has `public: true`, as a key/value map |
| `GET /navigation` | Public | Active navigation items sorted; optional `?location=header\|footer` |

Example — submit an inquiry:

```json
POST /api/v1/contact
{ "name": "Jane Visitor", "email": "jane@example.com",
  "subject": "Career coaching", "message": "I would like to discuss…" }
→ 201 { "success": true, "message": "Thank you for contacting us…", "data": [] }
```

Public post objects contain `title`, `slug`, `excerpt`, `body`, SEO fields,
`published_at`, `author` (name only), `featured_image`
(`{url, alt_text, mime_type, width, height}`) and `categories` (`name`, `slug`).

## Authentication

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `POST /auth/login` | Public, throttled 5/min per email+IP | `{email, password}` → `data.user`, `data.access_token`, `data.abilities`. Invalid credentials: generic 401 |
| `POST /auth/logout` | Bearer | Revokes the current token |
| `GET /auth/me` | Bearer | Current user (safe fields) + Gate-filtered `abilities` |

## Dashboard overview

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /dashboard/overview` | Bearer (admin/editor) | Aggregate counts: pages/posts (total/published/draft), services (total/visible), inquiries (`new`/`in_progress`/`responded`), and `recent_content` (latest 5 pages/posts with type/title/slug/status/updated_at) |

## Content management (`/admin/*`, Bearer required)

All list endpoints are paginated (`page`, `per_page` ≤ 50) with `meta`
pagination; listings omit full `body`/`message` content.

| Resource | Endpoints | Roles | Notes |
| --- | --- | --- | --- |
| Pages | `GET/POST /admin/pages`, `GET/PUT/DELETE /admin/pages/{page}`, `POST …/publish`, `POST …/archive` | Editor+Admin CRUD; publish/archive **Admin** | Filters: `status`, `search` (title). Created as drafts; client cannot set `status`/`published_at`/`created_by` |
| Posts | `GET/POST /admin/posts`, `GET/PUT/DELETE /admin/posts/{post}`, `POST …/publish`, `POST …/archive` | Editor+Admin CRUD; publish/archive **Admin** | Filters: `status`, `category` (slug), `search`. `category_ids` synced transactionally |
| Services | `GET/POST /admin/services`, `GET/PUT/DELETE /admin/services/{service}`, `POST …/visibility` | Editor+Admin (incl. visibility) | `is_visible`, `sort_order`, `category_ids`. No publish workflow |
| Categories | `GET/POST /admin/categories`, `GET/PUT/DELETE /admin/categories/{category}` | Editor+Admin | `search` by name; responses include `posts_count`/`services_count`; deletion detaches assignments only |
| Media | `GET/POST /admin/media`, `GET/DELETE /admin/media/{media}` | Editor+Admin (`media.manage`) | Upload: multipart `file` (JPEG/PNG/WebP/GIF, ≤10 MB) + optional `alt_text`. Filters: `search`, `mime_type`, `sort`. Referenced media deletion → 403 |
| Inquiries | `GET /admin/inquiries`, `GET /admin/inquiries/{inquiry}`, `PATCH …/{inquiry}`, `DELETE …/{inquiry}` | Editor+Admin | Filters: `status`, `search` (name/email/subject — never message). Listing uses a summary resource (preview only, no notes). PATCH accepts `status`, `admin_notes`; handler/timestamp set server-side |
| Settings | `GET/PUT /admin/settings` | **Admin** | Body: `{ "settings": { "site_name": "…", … } }`. Only catalogue keys; unknown keys and bad formats → 422 |
| Navigation | `GET/POST /admin/navigation`, `PUT/DELETE /admin/navigation/{navigationItem}` | **Admin** | `location` filter on list. URLs must be safe relative paths or http(s) |
| AI | `GET /admin/ai/status`, `POST /admin/ai/generate` | **Admin**, throttled 10/min/user | See [ai-assistant.md](ai-assistant.md). Disabled (503) when `AI_API_KEY` is unset |

## Users (`/users`, Bearer + `users.manage`, **Admin only**)

| Method & path | Purpose |
| --- | --- |
| `GET /users` | Paginated list; filters `search` (name/email), `role` |
| `POST /users` | Create user: `{name, email, password, password_confirmation, role}` → 201, password never returned |
| `PUT /users/{user}` | Update name/email; optional password change (revokes that user's tokens) |
| `DELETE /users/{user}` | Delete another user; self-deletion and last-administrator deletion are rejected |
| `PATCH /users/{user}/role` | Change role (`admin`/`editor`); admins cannot change their own role |

## Authorization summary

| Capability | Editor | Admin |
| --- | --- | --- |
| View dashboard + overview | ✓ | ✓ |
| Create/edit pages, posts, services, categories, media | ✓ | ✓ |
| Publish/archive pages & posts | ✗ | ✓ |
| Service visibility toggle | ✓ | ✓ |
| View/update/delete inquiries, internal notes | ✓ | ✓ |
| Upload/delete unreferenced media | ✓ | ✓ |
| Settings, navigation, users, AI generation | ✗ | ✓ |

Authorization is enforced by Laravel Gates/Policies on every endpoint;
the frontend additionally hides controls the current role cannot use.
