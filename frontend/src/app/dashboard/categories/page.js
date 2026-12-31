import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Container from "@/components/layout/Container";
import CategoriesManager from "@/components/admin/CategoriesManager";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { authedApiRequest } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Categories | Pathway Dashboard" },
  description: "Manage Pathway Insights categories.",
  robots: { index: false, follow: false },
};

const NOTICE_MESSAGES = {
  created: "Category created successfully.",
  deleted: "Category deleted successfully.",
};

export default async function DashboardCategoriesPage({ searchParams }) {
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q : "";
  const pageParam = Number.parseInt(params?.page ?? "1", 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const noticeParam = typeof params?.notice === "string" ? params.notice : null;
  const notice =
    params?.created === "1"
      ? NOTICE_MESSAGES.created
      : noticeParam && NOTICE_MESSAGES[noticeParam]
        ? NOTICE_MESSAGES[noticeParam]
        : null;

  const apiQuery = new URLSearchParams();
  if (query) apiQuery.set("search", query);
  apiQuery.set("page", String(page));
  apiQuery.set("per_page", "15");

  const { status: apiStatus, payload } = await authedApiRequest(
    `/admin/categories?${apiQuery.toString()}`,
  );

  if (apiStatus === 401) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/categories")}`);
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
            Categories unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load your categories because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/categories"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
            <Link
              href="/dashboard/posts"
              className="inline-flex items-center justify-center rounded-[2px] border border-navy/30 px-6 py-3 font-medium tracking-wide text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              Back to posts
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const categories = Array.isArray(payload.data) ? payload.data : [];
  const meta = payload.meta ?? { total: categories.length, current_page: page, last_page: 1 };

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Categories</h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">
            Organise Insights articles into topics. Deleting a category never deletes
            articles — they simply lose that category assignment.
          </p>
        </div>
        <Link
          href="/dashboard/categories/create"
          className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
        >
          Create category
        </Link>
      </div>

      <div className="mt-10">
        <CategoriesManager categories={categories} meta={meta} query={query} notice={notice} />
      </div>
    </Container>
  );
}
