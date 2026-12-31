# System architecture

Pathway is a two-application monorepo (single Git repository, no Docker):

| Part | Stack | Runs at |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router, JavaScript), React 19, Tailwind CSS v4 | `http://localhost:3000` |
| Backend | Laravel 13 (PHP 8.3+) REST JSON API, Sanctum, MySQL 8 (SQLite in tests) | `http://localhost:8000` |

```mermaid
flowchart LR
    visitor[Public visitor] --> web[Next.js public pages]
    editor[Admin / Editor] --> dash[Next.js dashboard]
    web -->|REST /api/v1<br/>public endpoints| api[Laravel API]
    dash -->|Route Handlers<br/>HttpOnly cookie| proxy[Next.js server proxy]
    proxy -->|Bearer token<br/>(server-only)| api
    api --> db[(MySQL)]
    api --> storage[(public disk<br/>storage/app/public)]
    api --> aip[OpenAI-compatible<br/>provider - optional]
```

## Frontend/backend communication

- **Public pages** call the Laravel API server-side (`src/lib/api`) with a
  `{success, message, data, meta?}` envelope. Failures degrade gracefully:
  navigation/settings falls back to built-in defaults, and content sections
  show error states instead of fabricated data.
- **Dashboard pages** are Server Components that fetch through
  `src/lib/auth/server.js`): the Sanctum bearer
  token lives only in an `HttpOnly` cookie (`pathway_admin_token`, SameSite
  Lax, Secure in production, 30-day `Max-Age`). Client components never see
  the token; mutations go through same-origin-guarded Next.js route handlers
  under `/api/admin/*`, which attach the token server-side. This is the
  security cornerstone of the dashboard: there is no token in
  `localStorage`/`sessionStorage`, HTML, props or logs.
- A Next.js **Proxy** (middleware) performs an optimistic redirect of
  unauthenticated `/dashboard/**` requests to `/login?next=…`; authoritative
  session validation always happens server-side against `GET /auth/me`.

## Authentication and authorization

- Login: `POST /api/v1/auth/login` (throttled 5/min per email+IP, generic
  401) issues a Sanctum personal access token; logout revokes it.
- Roles: exactly two — `admin` and `editor` (`users.role` enum). Laravel
  Gates (`dashboard.access`, `content.*`, `categories.manage`,
  `media.manage`, `inquiries.*`, `users/settings/navigation.manage`,
  `ai.use`) plus resource Policies enforce permissions per operation;
  abilities returned by `/auth/me` are a frontend convenience only.
- Privilege boundaries worth noting: publishing/archiving content,
  settings, navigation, users and AI generation are **admin-only**;
  editors create/edit drafts, manage media/categories/services visibility
  and process inquiries.

## Public website vs dashboard

- `/` … `/terms` (public): no authentication; publish-gated content only
  (pages/posts require `status=published` and a due `published_at`;
  services require `is_visible`).
- `/dashboard/**` and `/login`: `noindex`, session required.
- After CMS mutations, Next.js route handlers revalidate the relevant
  public paths (`/about`, `/insights`, `/services`, layout-wide for
  settings/navigation) so changes appear immediately.

## Data and files

- MySQL via Eloquent; see [database.md](database.md) for the schema.
- Uploaded images live on Laravel's `public` disk under generated UUID
  filenames (`media/Y/m/…`); the API returns storage URLs, never filesystem
  paths. Referenced media cannot be deleted (403).
- Tests run on in-memory SQLite (`phpunit.xml`) — the development MySQL
  database is never touched by the suite.
