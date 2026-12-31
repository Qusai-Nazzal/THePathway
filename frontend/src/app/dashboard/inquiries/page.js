import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Container from "@/components/layout/Container";
import InquiriesManager from "@/components/admin/InquiriesManager";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { INQUIRY_STATUS_LABELS } from "@/lib/admin/inquiries";
import { INQUIRY_STATUS_OPTIONS } from "@/lib/admin/inquiries";
import { authedApiRequest } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Inquiries | Pathway Dashboard" },
  description: "Manage Pathway contact inquiries.",
  robots: { index: false, follow: false },
};

const VALID_STATUSES = new Set(INQUIRY_STATUS_OPTIONS.map((option) => option.value).filter(Boolean));

export default async function DashboardInquiriesPage({ searchParams }) {
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q : "";
  const status =
    typeof params?.status === "string" && VALID_STATUSES.has(params.status) ? params.status : "";
  const pageParam = Number.parseInt(params?.page ?? "1", 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const notice = params?.notice === "deleted" ? "Inquiry deleted successfully." : null;

  const apiQuery = new URLSearchParams();
  if (query) apiQuery.set("search", query);
  if (status) apiQuery.set("status", status);
  apiQuery.set("page", String(page));
  apiQuery.set("per_page", "15");

  const { status: apiStatus, payload } = await authedApiRequest(
    `/admin/inquiries?${apiQuery.toString()}`,
  );

  if (apiStatus === 401) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/inquiries")}`);
  }

  if (apiStatus === 404) {
    notFound();
  }

  const unavailable = apiStatus !== 200 || !payload?.success;

  if (unavailable) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Inquiries unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load your inquiries because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/inquiries"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-[2px] border border-navy/30 px-6 py-3 font-medium tracking-wide text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const inquiries = Array.isArray(payload.data) ? payload.data : [];
  const meta = payload.meta ?? { total: inquiries.length, current_page: page, last_page: 1 };

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div>
        <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Inquiries</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          Messages sent through the public contact form. Move each inquiry from New to
          In progress to Resolved as you follow up.
        </p>
        {status ? (
          <p className="mt-3 text-sm text-muted">
            Showing inquiries with status{" "}
            <span className="font-medium text-navy">{INQUIRY_STATUS_LABELS[status] ?? status}</span>
          </p>
        ) : null}
      </div>

      <div className="mt-10">
        <InquiriesManager
          inquiries={inquiries}
          meta={meta}
          query={query}
          status={status}
          notice={notice}
        />
      </div>
    </Container>
  );
}
