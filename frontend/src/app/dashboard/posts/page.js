import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Container from "@/components/layout/Container";
import PostsManager from "@/components/admin/PostsManager";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { fetchAllCategories } from "@/lib/admin/server";
import { authedApiRequest, getSessionUser } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Posts | Pathway Dashboard" },
  description: "Manage Pathway Insights articles.",
  robots: { index: false, follow: false },
};

const NOTICE_MESSAGES = {
  created: "Article created successfully as a draft.",
  archived: "Article archived successfully.",
  deleted: "Article deleted successfully.",
};

export default async function DashboardPostsPage({ searchParams }) {
  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q : "";
  const status = typeof params?.status === "string" ? params.status : "";
  const category = typeof params?.category === "string" ? params.category : "";
  const pageParam = Number.parseInt(params?.page ?? "1", 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;
  const noticeParam = typeof params?.notice === "string" ? params.notice : null;
  const notice =
    params?.created === "1"
      ? NOTICE_MESSAGES.created
      : noticeParam && NOTICE_MESSAGES[noticeParam]
        ? NOTICE_MESSAGES[noticeParam]
        : null;

  const session = await getSessionUser();
  const abilities = session.status === "ok" ? session.abilities : [];

  const apiQuery = new URLSearchParams();
  if (query) apiQuery.set("search", query);
  if (status) apiQuery.set("status", status);
  if (category) apiQuery.set("category", category);
  apiQuery.set("page", String(page));
  apiQuery.set("per_page", "15");

  const [{ status: apiStatus, payload }, { categories }] = await Promise.all([
    authedApiRequest(`/admin/posts?${apiQuery.toString()}`),
    fetchAllCategories(),
  ]);

  if (apiStatus === 401) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/posts")}`);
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
            Posts unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load your articles because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/dashboard/posts"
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

  const posts = Array.isArray(payload.data) ? payload.data : [];
  const meta = payload.meta ?? { total: posts.length, current_page: page, last_page: 1 };

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Posts</h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">
            Write and manage articles for the public Insights section. New articles are
            saved as drafts and only appear publicly once an administrator publishes them.
          </p>
          <p className="mt-4 text-sm text-muted">
            <Link
              href="/dashboard/categories"
              className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy"
            >
              Manage categories
            </Link>
          </p>
        </div>
        <Link
          href="/dashboard/posts/create"
          className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
        >
          Create post
        </Link>
      </div>

      <div className="mt-10">
        <PostsManager
          posts={posts}
          meta={meta}
          query={query}
          status={status}
          category={category}
          categories={categories}
          notice={notice}
          abilities={abilities}
        />
      </div>
    </Container>
  );
}
