# Database design

Derived directly from `backend/database/migrations`. Conventions: surrogate
`id` primary keys, `created_at`/`updated_at` timestamps, foreign keys with
`nullOnDelete` for user references and `cascadeOnDelete` for pivot tables.

```mermaid
erDiagram
    users ||--o{ pages : "created_by"
    users ||--o{ posts : "author_id"
    users ||--o{ media : "uploaded_by"
    users ||--o{ inquiries : "handled_by"
    users ||--o{ personal_access_tokens : "tokenable (morph)"
    media ||--o{ pages : "featured_image_id"
    media ||--o{ posts : "featured_image_id"
    media ||--o{ services : "featured_image_id"
    categories ||--o{ category_post : ""
    posts ||--o{ category_post : ""
    categories ||--o{ category_service : ""
    services ||--o{ category_service : ""

    users {
        bigint id PK
        string name
        string email UK
        timestamp email_verified_at
        string password
        string remember_token
        enum role "admin|editor, default editor"
        timestamps Timestamps
    }
    personal_access_tokens {
        bigint id PK
        morphs tokenable_type, tokenable_id
        text name
        string token UK "sha256 hash"
        text abilities
        timestamp last_used_at
        timestamp expires_at "nullable (unused; tokens do not expire)"
        timestamps Timestamps
    }
    password_reset_tokens {
        string email PK
        string token
        timestamp created_at
    }
    sessions {
        string id PK
        bigint user_id FK
        string ip_address
        text user_agent
        longtext payload
        int last_activity
    }
    media {
        bigint id PK
        bigint uploaded_by FK
        string disk
        string path "unique with disk"
        string original_name
        string mime_type
        bigint size
        string alt_text
        int width
        int height
        timestamps Timestamps
    }
    pages {
        bigint id PK
        string title
        string slug UK
        text excerpt
        longtext body
        bigint featured_image_id FK
        bigint created_by FK
        string seo_title
        text seo_description
        enum status "draft|published|archived"
        timestamp published_at
        timestamps Timestamps
    }
    posts {
        bigint id PK
        string title
        string slug UK
        text excerpt
        longtext body
        bigint featured_image_id FK
        bigint author_id FK
        string seo_title
        text seo_description
        enum status "draft|published|archived"
        timestamp published_at
        timestamps Timestamps
    }
    services {
        bigint id PK
        string title
        string slug UK
        text excerpt
        longtext body
        bigint featured_image_id FK
        string seo_title
        text seo_description
        boolean is_visible
        int sort_order
        timestamps Timestamps
    }
    categories {
        bigint id PK
        string name
        string slug UK
        text description
        timestamps Timestamps
    }
    category_post {
        bigint category_id FK
        bigint post_id FK
        unique "category_id + post_id"
    }
    category_service {
        bigint category_id FK
        bigint service_id FK
        unique "category_id + service_id"
    }
    inquiries {
        bigint id PK
        string name
        string email
        string phone
        string subject
        text message
        enum status "new|in_progress|responded|archived"
        text admin_notes
        bigint handled_by FK
        timestamp handled_at
        timestamps Timestamps
    }
    navigation_items {
        bigint id PK
        string label
        string url
        enum location "header|footer"
        int sort_order
        boolean is_active
        boolean open_in_new_tab
        timestamps Timestamps
    }
    settings {
        bigint id PK
        string key UK
        longtext value
        string group
        timestamps Timestamps
    }
```

## Tables

| Table | Purpose | Key constraints |
| --- | --- | --- |
| `users` | Dashboard accounts | `email` unique; `role` enum `admin`/`editor` (added by a later migration, defaults to `editor`) |
| `personal_access_tokens` | Sanctum bearer tokens | `token` unique (stored hashed); `expires_at` nullable and unused |
| `password_reset_tokens`, `sessions` | Laravel framework tables (password resets are not exposed by the API) | — |
| `cache`, `jobs` | Framework cache/queue tables | Not used by application features |
| `media` | Uploaded images | `unique(disk, path)`; `uploaded_by` → users `nullOnDelete` |
| `pages` / `posts` | Editorial content | `slug` unique; `status` enum; featured image + creator/author FKs `restrictOnDelete` for media, `nullOnDelete` for users |
| `services` | Consultancy services | `slug` unique; `is_visible` + `sort_order` drive public ordering |
| `categories` | Shared taxonomy for posts/services | `slug` unique |
| `category_post`, `category_service` | Many-to-many pivots | Composite unique; both FKs `cascadeOnDelete` (deleting a category detaches, never deletes content) |
| `inquiries` | Contact-form submissions | `status` enum; `handled_by` → users `nullOnDelete`; `admin_notes` is dashboard-private |
| `navigation_items` | Header/footer links | `location` enum; ordering by `sort_order`, then `id` |
| `settings` | Key/value website settings | `key` unique; only keys in `config/settings.php` are manageable |

## Relationship notes

- Deleting a **user** preserves their content (creator/author/handler/media
  references become `null`); tokens are revoked by the controller.
- Deleting **media** is blocked while referenced (see the media controller):
  pages/posts/services keep `restrictOnDelete` features plus an application
  403 guard with usage counts.
- Deleting a **category** cascades only the pivot rows.
- Soft deletes are not used anywhere; deletions are permanent and confirmed
  in the UI.
