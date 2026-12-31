# Project overview and requirements

## Problem

Pathway is an international career development consultancy. Like many
professional-services firms, it needs two things that are usually in tension:
a polished public website that builds trust with prospective clients, and a
private way for a small team to keep that website's content current without
developer involvement for every change.

Before this platform, updating a service description or publishing a new
article required editing source code. Inquiries from the web contact form
arrived in a shared inbox with no tracking. There was no structured way to
route, classify or follow up that interest.

## Target audience

- **Public visitors** — professionals considering career coaching, leadership
  development, team workshops or interview preparation.
- **Pathway team members** — editors who draft and maintain content, and
  administrators who publish it, manage settings/navigation, and onboard users.

## Objectives

1. Present the consultancy credibly: services, insights (articles), about,
   contact route, legal pages.
2. Capture structured inquiries from the contact form and support a simple
   follow-up workflow (New → In Progress → Resolved).
3. Give non-technical team members a complete CMS for pages, posts,
   categories, services, media, inquiries, settings, navigation and users.
4. Enforce two roles (Administrator, Editor) with server-side authorization.
5. Assist editorial work with an optional AI assistant that drafts but never
   publishes.

## Functional requirements (implemented)

| Area | Implemented behaviour |
| --- | --- |
| Public website | Home, About, Services listing/detail, Insights listing/detail, Contact, Privacy, Terms, custom 404; SEO metadata from CMS fields |
| Authentication | Email/password login, throttled (5/min per email+IP), generic failure messages, no public registration |
| Dashboard | Overview statistics from real data; role-aware sidebar |
| Pages / Posts / Services | Full CRUD with drafts, publish/archive (admin), delete, slug validation, SEO fields, featured images; posts/services have category assignment |
| Categories | CRUD with post/service counts; deletion detaches assignments only |
| Media library | Upload (image validation, generated filenames), search/filter/sort, detail panel, protected deletion |
| Inquiries | Public submission (throttled 10/min/IP), inbox with search/status filters, detail view, private internal notes, status workflow, deletion |
| Settings | Catalogue-driven website settings (identity, contact, footer, internal notification), admin-only |
| Navigation | Header/footer item CRUD with safe-URL validation, ordering, active flags |
| Users | Admin-only account creation/editing/deletion, role changes, self-protection, last-administrator protection |
| AI assistant | Admin-only generation/rewrite/improve/expand/summarize/SEO via an OpenAI-compatible provider; disabled without credentials; drafts only |

## Non-functional requirements

- **Security:** tokens never reach browser JavaScript (HttpOnly cookie via a
  Next.js server boundary); Laravel is the authorization authority; private
  data (inquiry notes/messages, internal settings) never appears in public
  responses; uploads are MIME/size validated with generated filenames.
- **Privacy:** inquiry messages are not searchable in the inbox listing API
  and are excluded from listing payloads; internal notes are dashboard-only.
- **Accessibility:** semantic landmarks/forms, labelled controls, visible
  focus, text-labelled statuses, AA-minded contrast, reduced-motion support;
  responsive 360px–1440px.
- **Operability:** no Docker/WSL — native Windows development with Composer,
  npm, MySQL and `php artisan serve` / `npm run dev`.
- **Testability:** PHPUnit feature suite over in-memory SQLite; frontend
  lint + production build gates.

## Implemented scope

Phases 1–5 plus the 4.10 integration audit and this submission foundation:
public frontend, Laravel API, Sanctum authentication, complete CMS
dashboard, media management, AI assistant, demo seeding and this
documentation set.

## Explicit exclusions and limitations

- No AI assistant (Phase 5) beyond the editorial assistant described in
  [ai-assistant.md](ai-assistant.md); no general chatbot, autonomous
  publishing, RAG/vector search, or background job infrastructure.
- No email sending/replies, CRM, lead scoring, scheduling, billing, or
  multi-tenancy.
- No image editing/cropping or automatic optimisation.
- Sanctum tokens do not expire server-side (`sanctum.expiration` is `null`);
  the browser cookie lifetime (30 days) governs the dashboard session.
  Revocation happens on logout and on administrator password changes.
- Legal pages contain owner-review placeholders that must be resolved with
  legal advice before real production use (see [limitations.md](limitations.md)).
