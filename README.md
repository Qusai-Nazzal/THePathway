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
- Authentication is planned with Laravel Sanctum (`config/sanctum.php`,
  `HasApiTokens` on the User model, CORS in `config/cors.php` allows the
  frontend origin with credentials). No auth flows are implemented yet.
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
