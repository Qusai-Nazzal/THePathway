import Link from "next/link";
import Container from "@/components/layout/Container";
import NavigationManager from "@/components/admin/NavigationManager";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { authedApiRequest, requireRole } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Navigation | Pathway Dashboard" },
  description: "Manage Pathway website navigation.",
  robots: { index: false, follow: false },
};

export default async function DashboardNavigationPage() {
  const session = await requireRole("admin", "/dashboard/navigation");

  if (session.status !== "ok") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Navigation unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not verify your sign-in because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard/navigation"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { status, payload } = await authedApiRequest("/admin/navigation");

  if (status === 403) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <h1 className="font-serif text-3xl leading-tight text-navy">Access restricted</h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            Navigation can only be managed by administrators.
          </p>
          <Link
            href="/dashboard"
            className="mt-8 inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const unavailable = status !== 200 || !payload?.success;

  if (unavailable) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Navigation unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load the navigation items because the Pathway service
            is unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard/navigation"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const items = Array.isArray(payload.data) ? payload.data : [];

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div>
        <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Navigation</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          Manage the header and footer links of the public website. Changes appear
          on the public website as soon as you save.
        </p>
      </div>

      <div className="mt-10">
        <NavigationManager items={items} />
      </div>
    </Container>
  );
}
