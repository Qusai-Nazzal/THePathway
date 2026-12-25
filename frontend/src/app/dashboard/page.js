import Link from "next/link";
import Container from "@/components/layout/Container";
import { ROLE_LABELS } from "@/lib/auth/constants";
import { getSessionUser } from "@/lib/auth/server";

const ABILITY_LABELS = {
  "dashboard.access": "Access the dashboard",
  "content.create": "Create content",
  "content.update": "Edit content",
  "content.publish": "Publish content",
  "content.archive": "Archive content",
  "categories.manage": "Manage categories",
  "media.manage": "Manage media",
  "inquiries.view": "View inquiries",
  "inquiries.update": "Update inquiries",
  "users.manage": "Manage users and roles",
  "settings.manage": "Manage website settings",
  "navigation.manage": "Manage navigation",
};

const AREAS = [
  {
    title: "Content",
    summary:
      "Pages, posts, and services — the editorial content of the public website.",
    detail: "Coming in a later phase.",
  },
  {
    title: "Media",
    summary: "The shared image library used across pages, services, and articles.",
    detail: "Coming in a later phase.",
  },
  {
    title: "Inquiries",
    summary:
      "Messages submitted through the public contact form, ready to follow up.",
    detail: "Coming in a later phase.",
  },
  {
    title: "Website",
    summary: "Public settings and navigation for the live website.",
    detail: "Coming in a later phase.",
  },
];

export default async function DashboardOverviewPage() {
  const session = await getSessionUser();
  const user = session.user;
  const roleLabel = ROLE_LABELS[user.role] ?? user.role;
  const firstName = user.name?.trim().split(/\s+/)[0] ?? "there";
  const isAdmin = user.role === "admin";
  const abilities = (session.abilities ?? []).filter(
    (ability) => ABILITY_LABELS[ability],
  );

  return (
    <Container className="py-10 sm:py-12">
      <section
        aria-labelledby="overview-heading"
        className="relative overflow-hidden bg-navy px-6 py-12 text-ivory sm:px-10 sm:py-16"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 48 48"
          fill="none"
          className="pointer-events-none absolute -bottom-16 -right-10 h-64 w-64 text-copper opacity-20"
        >
          <path
            d="M7 40 H18 L26 28 L31 32 L41 14"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="square"
          />
          <path
            d="M32 13 H41 V22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="square"
          />
        </svg>
        <div className="relative max-w-2xl">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            Dashboard overview
          </p>
          <h1
            id="overview-heading"
            className="mt-6 font-serif text-4xl leading-[1.08] sm:text-5xl"
          >
            Welcome back, <span className="text-copper">{firstName}.</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ivory/75">
            This workspace will become the home for managing Pathway&rsquo;s
            website. Sign-in and roles are live today; content, media,
            inquiry, and website management areas arrive in later phases.
          </p>
          <p className="mt-8 inline-flex rounded-full border border-ivory/30 px-4 py-1.5 text-sm font-medium text-ivory">
            {roleLabel}
          </p>
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <section
          aria-labelledby="session-heading"
          className="border border-stone bg-white/60 p-6 sm:p-8 lg:col-span-5"
        >
          <h2 id="session-heading" className="font-serif text-2xl text-navy">
            Your session
          </h2>
          <dl className="mt-6 space-y-4 text-sm">
            <div className="flex items-baseline justify-between gap-6 border-b border-stone/70 pb-4">
              <dt className="font-medium text-muted">Signed in as</dt>
              <dd className="text-right font-medium text-navy">{user.name}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-6 border-b border-stone/70 pb-4">
              <dt className="font-medium text-muted">Email</dt>
              <dd className="break-all text-right font-medium text-navy">{user.email}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-6">
              <dt className="font-medium text-muted">Role</dt>
              <dd className="font-medium text-navy">{roleLabel}</dd>
            </div>
          </dl>

          {abilities.length > 0 ? (
            <>
              <h3 className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                Your access includes
              </h3>
              <ul className="mt-4 space-y-2">
                {abilities.map((ability) => (
                  <li key={ability} className="flex items-center gap-2.5 text-sm text-navy/80">
                    <span aria-hidden="true" className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-copper" />
                    {ABILITY_LABELS[ability]}
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          <p className="mt-8 border-t border-stone pt-5 text-sm leading-relaxed text-muted">
            Roles and permissions are enforced by the Pathway server.
            Visibility in this dashboard never replaces those checks.
          </p>
        </section>

        <section
          aria-labelledby="areas-heading"
          className="lg:col-span-7"
        >
          <h2 id="areas-heading" className="font-serif text-2xl text-navy">
            CMS areas
          </h2>
          <p className="mt-3 leading-relaxed text-muted">
            The management areas below are part of the dashboard architecture.
            They will become available as each phase is implemented — until
            then they are shown as upcoming rather than linked.
          </p>

          <ul className="mt-8 divide-y divide-stone border-y border-stone">
            {AREAS.map((area) => (
              <li
                key={area.title}
                className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-5"
              >
                <div className="min-w-0">
                  <h3 className="font-serif text-xl text-navy">{area.title}</h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                    {area.summary}
                  </p>
                </div>
                <span className="rounded-full border border-stone bg-white/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {area.detail}
                </span>
              </li>
            ))}

            {isAdmin ? (
              <li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-5">
                <div className="min-w-0">
                  <h3 className="font-serif text-xl text-navy">Users</h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                    Team accounts and administrator/editor roles.
                  </p>
                </div>
                <span className="rounded-full border border-stone bg-white/50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Coming in a later phase
                </span>
              </li>
            ) : (
              <li className="py-5">
                <h3 className="font-serif text-xl text-navy">Users</h3>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                  User administration is available to administrators only, so
                  it does not appear in your navigation.
                </p>
              </li>
            )}
          </ul>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              View public website
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-[2px] border border-navy/30 px-6 py-3 font-medium tracking-wide text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              Open the public contact page
            </Link>
          </div>
        </section>
      </div>
    </Container>
  );
}
