import Link from "next/link";
import { cn, formatDate } from "@/lib/utils";
import { getDashboardOverview, getSessionUser } from "@/lib/auth/server";
import Container from "@/components/layout/Container";
import StatCard from "@/components/admin/StatCard";
import { ROLE_LABELS } from "@/lib/auth/constants";
import PathwayLogo from "@/components/brand/PathwayLogo";

const CONTENT_TYPE_LABELS = {
  page: "Page",
  post: "Article",
};

const STATUS_LABELS = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export default async function DashboardOverviewPage() {
  const [session, overview] = await Promise.all([
    getSessionUser(),
    getDashboardOverview(),
  ]);

  const unavailable =
    session.status !== "ok" || overview.status !== "ok";

  const user = session.status === "ok" ? session.user : null;
  const roleLabel = user ? (ROLE_LABELS[user.role] ?? user.role) : "";
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  const data = overview.status === "ok" ? overview.data : null;

  const pages = data?.content?.pages ?? { total: 0, published: 0, draft: 0 };
  const posts = data?.content?.posts ?? { total: 0, published: 0, draft: 0 };
  const services = data?.content?.services ?? { total: 0, visible: 0 };
  const inquiries = data?.inquiries ?? { new: 0 };
  const recentContent = data?.recent_content ?? [];

  const today = new Date();
  const formattedDate = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(today);

  if (unavailable) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Dashboard unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load the dashboard overview because the Pathway
            service is unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-[2px] border border-navy/30 px-6 py-3 font-medium tracking-wide text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              View public website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      {/* Welcome area */}
      <section
        aria-labelledby="welcome-heading"
        className="relative overflow-hidden bg-navy px-6 py-12 text-ivory sm:px-10 sm:py-16 lg:px-12 lg:py-20"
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
          <h1 id="welcome-heading" className="mt-6 font-serif text-4xl leading-[1.08] sm:text-5xl">
            Welcome back, <span className="text-copper">{firstName}.</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ivory/75">
            This is your Pathway CMS workspace. You are signed in as{" "}
            <span className="font-medium">{user.name}</span> ({roleLabel}).{" "}
            From here you can review published and draft content, check pending
            inquiries, and open the public website.
          </p>
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-ivory/30 px-4 py-1.5 text-sm font-medium text-ivory">
            <span className="inline-block h-2 w-2 rounded-full bg-copper" />
            {roleLabel}
          </div>
          <p className="mt-4 text-sm text-ivory/60">{formattedDate}</p>
        </div>
      </section>

      {/* Overview statistics */}
      <section aria-labelledby="stats-heading" className="mt-12">
        <h2
          id="stats-heading"
          className="font-serif text-2xl text-navy sm:text-3xl"
        >
          Overview
        </h2>
        <p className="mt-3 leading-relaxed text-muted">
          Real counts from the Pathway service. Zeros mean no content exists
          yet — not missing data.
        </p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Published pages"
            value={pages.published}
            icon="page"
            context="Live on the public website"
            variant="default"
          />
          <StatCard
            label="Draft pages"
            value={pages.draft}
            icon="page"
            context={pages.draft > 0 ? "Awaiting publication" : "None yet"}
            variant="draft"
          />
          <StatCard
            label="Published articles"
            value={posts.published}
            icon="post"
            context="Live on the public website"
            variant="default"
          />
          <StatCard
            label="Pending inquiries"
            value={inquiries.new}
            icon="inquiry"
            context={
              inquiries.new > 0
                ? `Awaiting your response${inquiries.in_progress > 0 ? ` · ${inquiries.in_progress} in progress` : ""}`
                : inquiries.in_progress > 0
                  ? `${inquiries.in_progress} in progress`
                  : "No new messages"
            }
            variant="pending"
          />
        </div>
      </section>

      {/* Recently updated content */}
      <section
        aria-labelledby="recent-heading"
        className="mt-12 border border-stone bg-white/60 p-6 sm:p-8"
      >
        <h2 id="recent-heading" className="font-serif text-2xl text-navy">
          Recently updated
        </h2>
        <p className="mt-3 leading-relaxed text-muted">
          The most recently updated pages and articles across the CMS.
        </p>
        {recentContent.length > 0 ? (
          <ul className="mt-6 divide-y divide-stone/60 space-y-0">
            {recentContent.map((item) => (
              <li
                key={`${item.type}-${item.id}`}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-3 py-4 last:pb-0 first:pt-0"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif text-lg text-navy leading-tight">
                    {item.title}
                  </h3>
                  <div className="mt-1 inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-[2px] border px-2 py-0.5 leading-none",
                        item.status === "published"
                          ? "border-success/40 bg-success/5 text-success"
                          : "border-stone/40 bg-stone/5 text-muted",
                      )}
                    >
                      {STATUS_LABELS[item.status] ?? item.status}
                    </span>
                    <span className="text-stone">{CONTENT_TYPE_LABELS[item.type] ?? item.type}</span>
                  </div>
                </div>
                <p className="text-right text-sm text-muted">
                  {formatDate(item.updated_at)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-8 text-center text-muted">
            <p>No recently updated content.</p>
            <p className="mt-2 text-sm">
              Create pages and articles to see them appear here.
            </p>
          </div>
        )}
      </section>

      {/* Quick actions */}
      <section aria-labelledby="actions-heading" className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="actions-heading" className="font-serif text-2xl text-navy">
              Quick actions
            </h2>
            <p className="mt-2 leading-relaxed text-muted">
              Shortcuts to functionality that is available today.
            </p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/"
            className="flex flex-col items-start gap-2 rounded-[2px] border border-stone p-5 hover:border-copper hover:bg-copper/5 transition-colors"
          >
            <span className="text-muted">Visit website</span>
            <span className="font-serif text-lg text-navy">View public website</span>
          </Link>
          <Link
            href="/contact"
            className="flex flex-col items-start gap-2 rounded-[2px] border border-stone p-5 hover:border-copper hover:bg-copper/5 transition-colors"
          >
            <span className="text-muted">Public contact form</span>
            <span className="font-serif text-lg text-navy">Open contact page</span>
          </Link>
          <Link
            href="/dashboard/pages"
            className="flex flex-col items-start gap-2 rounded-[2px] border border-stone p-5 hover:border-copper hover:bg-copper/5 transition-colors"
          >
            <span className="text-muted">Content management</span>
            <span className="font-serif text-lg text-navy">Manage pages</span>
            <span className="mt-1 text-sm leading-relaxed text-muted">
              {pages.draft > 0
                ? `${pages.draft} draft ${pages.draft === 1 ? "page" : "pages"} awaiting publication`
                : "Create and edit website pages"}
            </span>
          </Link>
          {user?.role === "admin" ? (
            <Link
              href="/dashboard/settings"
              className="flex flex-col items-start gap-2 rounded-[2px] border border-stone p-5 hover:border-copper hover:bg-copper/5 transition-colors"
            >
              <span className="text-muted">Administration</span>
              <span className="font-serif text-lg text-navy">Website settings</span>
              <span className="mt-1 text-sm leading-relaxed text-muted">
                Identity, contact details, navigation and team accounts
              </span>
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="flex flex-col items-start gap-2 rounded-[2px] border border-stone/40 bg-stone/5 p-5 cursor-not-allowed text-muted"
            >
              <span>Administration</span>
              <span className="font-serif text-lg text-stone">Settings · Navigation · Users</span>
              <span className="mt-1 inline-flex items-center gap-1 rounded-[2px] border border-stone/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                Administrators only
              </span>
            </span>
          )}
        </div>
      </section>

      {/* Editorial guidance */}
      <section
        aria-labelledby="guidance-heading"
        className="mt-12 rounded-[2px] border border-stone bg-white/60 p-6 sm:p-8"
      >
        <h2 id="guidance-heading" className="font-serif text-2xl text-navy">
          Editorial guidance
        </h2>
        <p className="mt-3 leading-relaxed text-muted">
          Your next steps in the Pathway CMS workspace:
        </p>
        <ul className="mt-5 space-y-3 text-sm leading-relaxed text-navy/90">
          <li className="flex gap-3">
            <span aria-hidden="true" className="shrink-0 text-copper">›</span>
            <span>
              Review the <strong>draft pages</strong> above and publish them
              when ready. Publishing is available to administrators. You can
              open the{" "}
              <Link href="/dashboard/pages" className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4">
                pages manager
              </Link>{" "}
              to edit them.
            </span>
          </li>
          <li className="flex gap-3">
            <span aria-hidden="true" className="shrink-0 text-copper">›</span>
            <span>
              Respond to any <strong>pending inquiries</strong> from the public
              contact form.
            </span>
          </li>
          <li className="flex gap-3">
            <span aria-hidden="true" className="shrink-0 text-copper">›</span>
            <span>
              Preview the <strong>public website</strong> to see how your
              published content appears to visitors.
            </span>
          </li>
        </ul>
        <p className="mt-5 border-t border-stone pt-5 text-xs leading-relaxed text-muted">
          All CMS modules are available now from the sidebar. Website settings,
          navigation and user accounts are administrators only.
        </p>
      </section>
    </Container>
  );
}
