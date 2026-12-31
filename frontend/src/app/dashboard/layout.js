import Link from "next/link";
import PathwayLogo from "@/components/brand/PathwayLogo";
import DashboardShell from "@/components/admin/DashboardShell";
import { getIntendedPath, requireSession } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Dashboard | Pathway" },
  description: "Pathway CMS dashboard.",
  robots: { index: false, follow: false },
};

function buildNavItems(user) {
  const isAdmin = user.role === "admin";

  return [
    { label: "Overview", href: "/dashboard", icon: "overview" },
    { label: "Pages", href: "/dashboard/pages", icon: "page", group: "Content" },
    { label: "Posts", href: "/dashboard/posts", icon: "article", group: "Content" },
    { label: "Categories", href: "/dashboard/categories", icon: "categories", group: "Content" },
    { label: "Services", href: "/dashboard/services", icon: "service", group: "Content" },
    { label: "Media", href: "/dashboard/media", icon: "media" },
    { label: "Inquiries", href: "/dashboard/inquiries", icon: "inquiries" },
    ...(isAdmin
      ? [
          { label: "Settings", href: "/dashboard/settings", icon: "settings" },
          { label: "Navigation", href: "/dashboard/navigation", icon: "navigation" },
          { label: "Users", href: "/dashboard/users", icon: "users" },
          { label: "AI Assistant", href: "/dashboard/ai-assistant", icon: "sparkles" },
        ]
      : []),
  ];
}

export default async function DashboardLayout({ children }) {
  const intendedPath = await getIntendedPath();
  const session = await requireSession(intendedPath);

  if (session.status === "unavailable") {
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
            We could not verify your sign-in because the Pathway service is
            unavailable right now. Your session has not been treated as
            signed out — please try again in a moment.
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
    <DashboardShell user={session.user} navItems={buildNavItems(session.user)}>
      {children}
    </DashboardShell>
  );
}
