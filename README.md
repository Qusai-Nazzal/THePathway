# Pathway

Premium international career development consultancy website with a CMS
dashboard and an AI content assistant. This repository currently contains
the Phase 2 infrastructure foundation only — no product features yet.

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
- Authentication uses Laravel Sanctum bearer tokens (`HasApiTokens` on the
  User model; see "API" below). There is no public registration endpoint;
  administrators manage dashboard users.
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
| `POST /auth/login`            | Public      | Log in and issue an access token     |
| `POST /auth/logout`           | Sanctum     | Revoke the current access token      |
| `GET /auth/me`                | Sanctum     | Current user (safe fields) + abilities |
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
├── backend/    Laravel API (monolith)
├── frontend/   Next.js (src/ App Router)
└── docs/
```
