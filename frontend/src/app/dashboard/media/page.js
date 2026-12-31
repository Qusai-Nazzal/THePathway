import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Container from "@/components/layout/Container";
import MediaManager from "@/components/admin/MediaManager";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { authedApiRequest } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Media Library | Pathway Dashboard" },
  description: "Manage Pathway media library images.",
  robots: { index: false, follow: false },
};

const VALID_SORTS = new Set(["newest", "oldest", "name", "largest", "smallest"]);
const VALID_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export default async function DashboardMediaPage({ searchParams }) {
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q : "";
  const mimeType =
    typeof params?.type === "string" && VALID_TYPES.has(params.type) ? params.type : "";
  const sort =
    typeof params?.sort === "string" && VALID_SORTS.has(params.sort) ? params.sort : "newest";
  const pageParam = Number.parseInt(params?.page ?? "1", 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const apiQuery = new URLSearchParams();
  if (query) apiQuery.set("search", query);
  if (mimeType) apiQuery.set("mime_type", mimeType);
  apiQuery.set("sort", sort);
  apiQuery.set("page", String(page));
  apiQuery.set("per_page", "15");

  const { status: apiStatus, payload } = await authedApiRequest(
    `/admin/media?${apiQuery.toString()}`,
  );

  if (apiStatus === 401) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/media")}`);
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
            Media library unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load the media library because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/media"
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

  const media = Array.isArray(payload.data) ? payload.data : [];
  const meta = payload.meta ?? { total: media.length, current_page: page, last_page: 1 };

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div>
        <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Media Library</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          Upload and organise the images used across the public website. Images in use as
          featured images are protected from deletion.
        </p>
      </div>

      <div className="mt-10">
        <MediaManager media={media} meta={meta} query={query} mimeType={mimeType} sort={sort} />
      </div>
    </Container>
  );
}
