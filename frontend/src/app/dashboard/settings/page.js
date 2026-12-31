import Link from "next/link";
import Container from "@/components/layout/Container";
import SettingsWorkspace from "@/components/admin/SettingsWorkspace";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { authedApiRequest, requireRole } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Website Settings | Pathway Dashboard" },
  description: "Manage Pathway website settings.",
  robots: { index: false, follow: false },
};

export default async function DashboardSettingsPage() {
  const session = await requireRole("admin", "/dashboard/settings");

  if (session.status !== "ok") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Settings unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not verify your sign-in because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { status, payload } = await authedApiRequest("/admin/settings");

  if (status === 403) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <h1 className="font-serif text-3xl leading-tight text-navy">Access restricted</h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            Website settings can only be managed by administrators.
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
            Settings unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load the website settings because the Pathway service
            is unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const settings = {};
  for (const item of Array.isArray(payload.data) ? payload.data : []) {
    settings[item.key] = item.value ?? "";
  }

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-3xl">
        <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Website Settings</h1>
        <p className="mt-3 leading-relaxed text-muted">
          Configure the public website&rsquo;s identity, contact details and footer text.
          Changes apply to the public website as soon as you save.
        </p>
      </div>

      <div className="mt-10 max-w-3xl">
        <SettingsWorkspace settings={settings} />
      </div>
    </Container>
  );
}
