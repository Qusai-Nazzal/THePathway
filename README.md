# Pathway

Pathway is the website and content-management system for an international
career development consultancy. The public website presents the consultancy's
services and articles and accepts contact inquiries; an authenticated CMS
dashboard lets the Pathway team manage that content.

## Features

**Public website**

- Home, About, Services, and Insights (articles) sections with SEO metadata
- Contact form that stores inquiries in the CMS (throttled, validated)
- Privacy Policy and Terms of Use pages, custom not-found experience
- Responsive, accessible design (WCAG AA-minded), reduced-motion support

**CMS dashboard** (sign-in required; roles: Administrator and Editor)

- Overview with real content statistics and recently updated content
- Pages, Posts (with categories) and Services management
- Media library with featured-image picker in every content editor
- Inquiry inbox with status workflow and private internal notes
- Website Settings and Navigation management (administrators only)
- User management with administrator/editor roles (administrators only)
- Role-aware navigation; Laravel Gates remain the authorization authority

All planned CMS modules — including the AI Content Assistant — are
implemented. The dashboard is feature-complete for the current product scope.

## Project status

| Phase | Scope | Status |
| ----- | ----- | ------ |
| 1 | Project foundation | Done |
| 2 | Laravel API (content, auth, inquiries, media, settings, navigation, users) | Done |
| 3 | Public website | Done |
| 4.1 | CMS dashboard foundation (Sanctum auth, secure server-side boundary) | Done |
| 4.2 | Dashboard overview with real CMS statistics | Done |
| 4.3 | Pages management | Done |
| 4.4 | Posts & Categories management | Done |
| 4.5 | Services management | Done |
| 4.6 | Media library & featured-image integration | Done |
| 4.7 | Inquiries management | Done |
| 4.8 | Website Settings & Navigation management | Done |
| 4.9 | User management | Done |
| 4.10 | CMS integration & quality audit | Done |
| 5.1–5.5 | AI Content Assistant (provider, generation, rewriting, SEO, post integration) | Done |

This is a working codebase under active development, not a production release.
There is no licence file in the repository yet; a licence should be chosen by
the project owner before any reuse. Photography is credited in
[`docs/frontend-assets.md`](docs/frontend-assets.md).

## Architecture

Two independent applications in one repository (no Docker, native Windows
development):

| Part     | Stack                                              | Dev server                  |
| -------- | -------------------------------------------------- | --------------------------- |
| Frontend | Next.js 16 (App Router, JavaScript) + React + Tailwind CSS v4, ESLint | `http://localhost:3000` |
| Backend  | Laravel 13 (PHP) REST JSON API, Sanctum auth, MySQL 8 via Eloquent | `http://localhost:8000` |

- API base path: **`/api/v1`** (e.g. `GET http://localhost:8000/api/v1/health`).
- The frontend reads the API base from `NEXT_PUBLIC_API_URL`
  (see `frontend/.env.example`).
- Authentication uses Laravel Sanctum. The dashboard never exposes tokens to
  browser JavaScript: the Next.js server validates the session against the
  API and keeps the token in an HttpOnly cookie (see `frontend/src/lib/auth`).
  There is no public registration endpoint; administrators manage dashboard
  users. Roles (`admin`, `editor`) and their abilities come from the API.
- Tests: backend PHPUnit defaults to in-memory SQLite; they do not need MySQL.

## Prerequisites (verified locally)

- PHP 8.4 (Herd Lite) with `pdo_mysql`, Composer 2.8
- Node.js 22.24.0 / npm 11.12.1
- MySQL Server 8.0 service `MySQL80` on `127.0.0.1:3306`
- Git

> Note: the scaffolded ESLint 10 has an upstream plugin peer-dependency
> mismatch (`eslint-config-next` plugins declare `eslint ^9`), so
> `npm ls` reports them as invalid. This is an upstream issue unrelated
> to the Node version; `npm run lint` and `npm run build` currently pass.

## Backend (Laravel)

```powershell
cd backend
composer install
copy .env.example .env   # fresh clones only; then php artisan key:generate
php artisan serve        # http://localhost:8000
```

Pathway uses MySQL 8 as its database. For a fresh clone:

1. Install and start MySQL Server 8 locally.
2. Create the database using utf8mb4:

```sql
CREATE DATABASE pathway CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

3. Create a dedicated application user with permissions limited to
   `pathway.*`:

```sql
CREATE USER 'pathway'@'127.0.0.1' IDENTIFIED BY '<choose-a-local-password>';
GRANT ALL PRIVILEGES ON pathway.* TO 'pathway'@'127.0.0.1';
FLUSH PRIVILEGES;
```

4. Configure the `DB_*` values in your local `backend/.env` (never commit
   `.env`; see `backend/.env.example`):

```ini
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=pathway
DB_USERNAME=pathway
DB_PASSWORD=<your-local-password>
```

5. Run the migrations:

```powershell
php artisan migrate
```

## API

Base path: `/api/v1`. Successful responses use
`{ "success": true, "message": "...", "data": { ... } }`; failures use
`{ "success": false, "message": "...", "errors": { ... } }` with the
matching HTTP status (validation `422`, unauthenticated `401`, forbidden
`403`, not found `404`, throttled `429`).

Authentication is an opaque Sanctum bearer token. `POST /auth/login` with
`{ "email": ..., "password": ... }` returns `data.access_token`; send it as
`Authorization: Bearer <token>`. Login is throttled to 5 attempts per minute
per email/IP, and invalid credentials return `401` with a generic message.
There is no public registration endpoint.

| Endpoint                      | Access      | Description                          |
| ----------------------------- | ----------- | ------------------------------------ |
| `GET /health`                 | Public      | Service health check                 |
| `GET /pages/{slug}`           | Public      | Published page by slug (else `404`)  |
| `GET /services`               | Public      | Visible services, sorted by `sort_order` |
| `GET /services/{slug}`        | Public      | Visible service by slug (else `404`) |
| `GET /posts`                  | Public      | Published posts (paginated; see below) |
| `GET /posts/{slug}`           | Public      | Published post by slug (else `404`)  |
| `POST /contact`               | Public      | Submit a contact inquiry (throttled to 10/min/IP) |
| `GET /settings/public`        | Public      | Approved public settings as a key/value map |
| `GET /navigation`             | Public      | Active navigation items, sorted; optional `?location=header\|footer` |
| `POST /auth/login`            | Public      | Log in and issue an access token     |
| `POST /auth/logout`           | Sanctum     | Revoke the current access token      |
| `GET /auth/me`                | Sanctum     | Current user (safe fields) + abilities |
| `GET /admin/inquiries`        | Editor/Admin | Paginated inquiries, newest first; optional `?status=` filter |
| `GET /admin/inquiries/{inquiry}` | Editor/Admin | Full inquiry detail        |
| `PATCH /admin/inquiries/{inquiry}` | Editor/Admin | Update `status`/`admin_notes`; handler assigned server-side |
| `GET /admin/media`            | Editor/Admin | Paginated media library (with featured counts) |
| `POST /admin/media`           | Editor/Admin | Upload an image (`file`, max 10 MB; jpg/png/webp/gif) |
| `GET /admin/media/{media}`    | Editor/Admin | Media detail               |
| `DELETE /admin/media/{media}` | Editor/Admin | Delete unreferenced media (file + record); in-use media returns `403` |
| `GET\|POST /admin/pages`      | Editor/Admin | List/create pages (created as drafts) |
| `GET\|PUT\|DELETE /admin/pages/{page}` | Editor/Admin | Page detail/update/delete |
| `POST /admin/pages/{page}/publish\|archive` | Admin | Publish (sets `published_at`) / archive a page |
| `GET\|POST /admin/posts`      | Editor/Admin | List/create posts (created as drafts; supports `status`/`category`/`search` filters) |
| `GET\|PUT\|DELETE /admin/posts/{post}` | Editor/Admin | Post detail/update/delete (category sync via `category_ids`) |
| `POST /admin/posts/{post}/publish\|archive` | Admin | Publish (sets `published_at`) / archive a post |
| `GET\|POST /admin/services`   | Editor/Admin | List/create services (visibility, `sort_order`, categories) |
| `GET\|PUT\|DELETE /admin/services/{service}` | Editor/Admin | Service detail/update/delete |
| `GET\|POST /admin/categories` | Editor/Admin | List/create categories (list supports `search`/`page`/`per_page`) |
| `GET\|PUT\|DELETE /admin/categories/{category}` | Editor/Admin | Category detail/update/delete (deleting keeps posts/services, removes pivots) |
| `GET\|PUT /admin/settings`    | Admin       | List/update approved website settings (`config/settings.php`) |
| `GET\|POST /admin/navigation` | Admin       | List/create navigation items |
| `PUT\|DELETE /admin/navigation/{navigationItem}` | Admin | Update/delete a navigation item |
| `GET /users`                  | Admin       | List dashboard users                 |
| `PATCH /users/{user}/role`    | Admin       | Set a user's role (`admin`/`editor`); admins cannot change their own role |

Public content visibility: pages and posts require `status = published`
and a `published_at` that is unset or not in the future (drafts, archived,
and future-scheduled items return `404` on detail endpoints); services
require `is_visible = true` and are sorted by `sort_order`. Featured media
is serialized as `{url, alt_text, mime_type, width, height}` with the URL
generated from the configured storage disk (no disk name or filesystem path
is exposed). Post authors expose only their public `name`, and categories
expose only `name` and `slug`.

`GET /posts` supports `page` (default 1), `per_page` (default 15, maximum
50 — larger values are capped), `category` (category slug), and `search`
(title substring). Results are sorted newest `published_at` first, and
paginated responses include `meta` (`current_page`, `per_page`, `total`,
`last_page`) alongside `data`; for example, a post object contains `title`,
`slug`, `excerpt`, `body`, SEO fields, `published_at`, `author`, `featured_image`,
and `categories`.

Contact inquiries are submitted publicly with `name`, `email`, optional
`phone`/`subject`, and `message`; administrative fields (`status`,
`admin_notes`, `handled_by`, `handled_at`) sent by visitors are ignored and
new inquiries always start as `new`. Dashboard users can list (filter by
`status`), view, and update inquiries (`new`, `in_progress`, `responded`,
`archived`); the handler and handling timestamp are always assigned from
the authenticated user and the server clock on update.

Settings management is admin-only and limited to the approved keys in
`config/settings.php` (unknown keys or wrongly formatted values are
rejected); the public settings endpoint exposes only keys marked public.
Navigation management is admin-only; URLs must be safe relative paths or
`http(s)` URLs (`javascript:`, protocol-relative, and other schemes are
rejected).

Media uploads are validated server-side (actual image content, MIME type,
and a 10 MB limit), stored on the configured `public` disk under a
server-generated UUID filename (client filenames are never used as storage
paths), and recorded with the authenticated uploader and measured image
dimensions. Run `php artisan storage:link` after a fresh clone so public
media URLs resolve. Media referenced as a featured image cannot be
deleted; deleting unreferenced media removes the database record first and
then the physical file.

In dashboard content endpoints, create/update never accept `status`,
`published_at`, or ownership fields from the client: pages and posts are
created as drafts with the authenticated user as creator/author, and only
admins can publish (which sets `published_at` server-side) or archive via
the dedicated endpoints. Post/service category assignments are validated
and synchronized transactionally. Dashboard list endpoints are paginated
(default 15, maximum 50 per page) with the same `meta` pagination object.

Authorization is enforced server-side with Laravel Gates and a user policy;
the `abilities` returned by `/auth/me` are for frontend convenience only.
Editors can access the dashboard APIs, create/edit content, manage
categories and media, and view/update inquiries, but cannot publish or
archive content, manage users, or manage settings/navigation. Admins can do
everything editors can, plus publish/archive content, manage users and
roles, and manage website settings and navigation.

Backend tests use an isolated in-memory SQLite database (see
"Verification" below), so they never touch the development MySQL database.

## Frontend (Next.js)

```powershell
cd frontend
npm install
copy .env.example .env.local   # fresh clones only
npm run dev                    # http://localhost:3000
```

The public website uses Next.js 16 (App Router, JavaScript), React 19, and
Tailwind CSS v4. Structure: `src/app` (layout, global styles, pages),
`src/components/{brand,layout,ui}` (logo, header/footer, reusable UI),
and `src/lib` (API client and content data access, site fallbacks, utilities).
The design system is defined as Tailwind `@theme` tokens in
`src/app/globals.css` — Pathway navy/ivory/copper/slate/stone palette,
DM Serif Display headings with Inter body text (loaded via `next/font`),
8-point spacing, max content width 1280px, subtle radii/shadows, and
visible copper focus indicators with reduced-motion support.

API access goes through `src/lib/api/client.js`, configured by
`NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`); it parses
the backend response envelope and throws a typed `ApiError` (status +
field errors) on failure. Never put secrets in `NEXT_PUBLIC_*` variables.
Header/footer navigation and public settings are fetched from Laravel with
graceful fallbacks when the API is unavailable or returns no items. The
frontend has no test runner yet; verify with `npm run lint` and
`npm run build` (see "Verification" below).

## AI Content Assistant

The dashboard includes an administrator-only AI assistant (`/dashboard/ai-assistant`)
for drafting and refining Insights articles. It is an editorial tool, not a
chatbot: generation produces a reviewable draft that is only saved when an
administrator continues into the post editor and saves it as an unpublished draft.
Nothing is ever published automatically.

**Architecture:** browser → Next.js route handlers (HttpOnly cookie) →
Laravel `AiAssistantController` → `AiAssistantService` (prompt construction,
structured-output validation, HTML sanitization) → `AiProvider` interface →
`OpenAiCompatibleProvider` (Laravel HTTP client). To support another provider,
implement `AiProvider` and bind it in `AppServiceProvider`; the editorial
workflow does not change.

**Configuration** (server environment only — never commit a real key):

```ini
AI_PROVIDER=openai-compatible
AI_API_KEY=
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
AI_TIMEOUT=60
AI_MAX_OUTPUT_TOKENS=2000
```

The AI assistant is **optional**. Live generation requires **your own API key**
from an OpenAI-compatible provider (for example OpenAI, or any provider exposing
the same chat-completions API via `AI_BASE_URL`); the repository contains no key
and none is ever committed. To enable it locally:

1. Copy `backend/.env.example` to `backend/.env` (fresh clones) and set
   `AI_API_KEY` to your personal provider key in that local file only.
2. Optionally adjust `AI_BASE_URL`, `AI_MODEL`, `AI_TIMEOUT` and
   `AI_MAX_OUTPUT_TOKENS` for your provider.
3. Restart the backend (`php artisan serve`) so Laravel reloads the environment.
   The assistant page will then show the provider as configured.

With `AI_API_KEY` empty the assistant shows a clear "not configured" state and
the rest of the CMS — public website, posts, pages, media, inquiries — works
completely normally; no AI behaviour is simulated. Generation is rate-limited
(10 requests per minute per administrator), inputs are length-capped, provider
errors are returned as safe application messages, and generated HTML is
sanitized against the same allow-list used by the public website.

**Operations:** generate article draft (title/excerpt/body/SEO as structured
JSON), rewrite, improve, expand, summarize, and SEO metadata. Generated
content must always be reviewed by an administrator before use.

## Demo data (optional)

For local demonstration or evaluation, seed realistic sample content:

```powershell
cd backend
php artisan db:seed --class=DemoSeeder
```

This creates (idempotently — safe to re-run):

- **Admin:** `admin@pathway.demo` / `demo-admin-password`
- **Editor:** `editor@pathway.demo` / `demo-editor-password`

Override them locally with `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`,
`DEMO_EDITOR_EMAIL`, `DEMO_EDITOR_PASSWORD` (and matching `*_NAME` variables)
in `backend/.env`. The seeder refuses to run outside `local`/`testing`/`demo`
environments, never overwrites an existing account's password, and is **not**
run by the default `DatabaseSeeder`. Seeded content includes published/draft
pages, posts with categories and featured images, services, navigation,
settings and sample inquiries in each inbox status. These credentials are
demo-only — change or remove them before any real deployment.

## Troubleshooting

- **Backend returns 500 / "APP_KEY" errors:** copy `backend/.env.example` to
  `backend/.env` and run `php artisan key:generate`.
- **Frontend shows fallback navigation/footer:** the API is unreachable —
  confirm the backend is running on port 8000 and
  `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1` in `frontend/.env.local`,
  then restart `npm run dev`.
- **Public images 404:** run `php artisan storage:link` so
  `backend/public/storage` points at uploaded files.
- **Database connection refused:** start MySQL and confirm the `DB_*` values
  in `backend/.env`, then `php artisan migrate`.
- **Lint reports plugin peer-dependency warnings:** known harmless upstream
  mismatch between ESLint 10 and `eslint-config-next` (see Prerequisites);
  `npm run lint` itself passes.

## Documentation

Full technical documentation lives in [`docs/`](docs/README.md): project
overview, architecture (with diagram), database design/ERD, API reference,
AI assistant, security, testing, and known limitations.

## Verification

```powershell
# Backend
cd backend; php artisan test; php artisan route:list --path=api

# Frontend
cd frontend; npm run lint; npm run build
```

## Layout

```text
pathway/
├── backend/    Laravel 13 API (api/v1, Sanctum, MySQL; SQLite in-memory tests)
├── frontend/   Next.js 16 public website + CMS dashboard (src/ App Router)
└── docs/       Project documentation (e.g. frontend image licences)
```
1. Full application architecture

<img width="2164" height="3752" alt="image" src="https://github.com/user-attachments/assets/c5b9aedf-b76f-40c9-bee5-951744090755" />

2. How authentication works

<img width="2564" height="2298" alt="image" src="https://github.com/user-attachments/assets/644616b5-0b9f-4fb3-94e2-249a1f713250" />

3. Backend modules and database relationships

<img width="1406" height="1862" alt="image" src="https://github.com/user-attachments/assets/8839299c-a0e2-4bb6-a3f3-741df2ff2218" />

AI functionality

<img width="3438" height="152" alt="image" src="https://github.com/user-attachments/assets/f6cff93c-c269-40f8-9f83-3eea3fb2fc8f" />
