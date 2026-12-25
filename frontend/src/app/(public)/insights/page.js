import { Suspense } from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import MediaImage from "@/components/ui/MediaImage";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn, formatDate } from "@/lib/utils";
import { getPosts } from "@/lib/api/content";

function extractCategories(posts) {
  const seen = new Set();
  const categories = [];

  for (const post of posts) {
    for (const category of post.categories ?? []) {
      if (category.slug && !seen.has(category.slug)) {
        seen.add(category.slug);
        categories.push(category);
      }
    }
  }

  return categories;
}

function PostMeta({ post, className }) {
  if (!post.author && !post.published_at) {
    return null;
  }

  return (
    <p className={className}>
      {post.author ? (
        <span className="font-medium text-navy/80">
          By <span className="text-navy">{post.author.name}</span>
        </span>
      ) : null}
      {post.author && post.published_at ? (
        <span aria-hidden="true" className="mx-2 text-copper">
          ·
        </span>
      ) : null}
      {post.published_at ? (
        <time dateTime={post.published_at} className="text-muted">
          {formatDate(post.published_at)}
        </time>
      ) : null}
    </p>
  );
}

async function InsightsContent({ searchParams }) {
  const params = await searchParams;
  const category = params.category || undefined;
  const page = Math.max(1, Number(params.page) || 1);

  let posts = [];
  let meta = null;
  let failed = false;

  try {
    const result = await getPosts({ category, page });

    posts = result.posts;
    meta = result.meta;
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <ErrorState
        title="Insights unavailable"
        message="We could not load our articles right now. Please try again shortly."
        action={
          <Button href="/insights" variant="secondary">
            Try again
          </Button>
        }
      />
    );
  }

  if (posts.length === 0) {
    return (
      <EmptyState
        title="No published insights yet"
        message={
          category
            ? "There are no articles in this category at the moment. Please check back soon."
            : "Our articles will appear here once they are published. Please check back soon."
        }
        action={
          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/insights" variant="secondary">
              View all insights
            </Button>
            <Button href="/" variant="ghost">
              Return to homepage
            </Button>
          </div>
        }
      />
    );
  }

  const [featured, ...rest] = posts;
  const categories = extractCategories(posts);

  const buildUrl = (nextCategory, nextPage) => {
    const params = new URLSearchParams();
    if (nextCategory && nextCategory !== "") {
      params.set("category", nextCategory);
    }
    if (nextPage && nextPage > 1) {
      params.set("page", String(nextPage));
    }
    const query = params.toString();
    return query ? `/insights?${query}` : "/insights";
  };

  return (
    <>
      <section aria-labelledby="insights-heading" className="relative overflow-hidden bg-navy text-ivory">
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 48 48"
          fill="none"
          className="pointer-events-none absolute -bottom-20 -right-10 h-80 w-80 text-copper opacity-20"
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
        <Container className="relative py-16 sm:py-20 lg:py-24">
          <Breadcrumbs
            tone="light"
            items={[
              { label: "Home", href: "/" },
              { label: "Insights", href: "/insights" },
            ]}
          />
          <p className="mt-10 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            The Pathway Journal
          </p>
          <h1
            id="insights-heading"
            className="mt-6 max-w-3xl font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl"
          >
            Ideas for the <span className="text-copper">road ahead.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/75">
            Perspectives, practical advice and resources to help you navigate
            your professional journey.
          </p>
        </Container>
      </section>

      <section aria-label="Featured insight">
        <Container className="pb-10 pt-16 sm:pb-14 sm:pt-20 lg:pb-16 lg:pt-24">
          <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              {featured.categories?.length ? (
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                  {featured.categories.map((category) => category.name).join(" · ")}
                </p>
              ) : null}
              <h2 className="mt-5 font-serif text-5xl leading-tight text-navy sm:text-6xl">
                <Link
                  href={`/insights/${featured.slug}`}
                  className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                >
                  {featured.title}
                </Link>
              </h2>
              {featured.excerpt ? (
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                  {featured.excerpt}
                </p>
              ) : null}
              <PostMeta post={featured} className="mt-8 text-sm" />
              <div className="mt-10">
                <Button href={`/insights/${featured.slug}`} variant="secondary">
                  Read the article
                </Button>
              </div>
            </div>
            <MediaImage
              media={featured.featured_image}
              title={featured.title}
              priority
              className="aspect-[16/10] lg:aspect-[21/9]"
              sizes="(min-width: 1024px) 50vw, 100vw"
            />
          </article>
        </Container>
      </section>

      {rest.length > 0 ? (
      <section aria-labelledby="recent-heading">
        <Container className="pb-20 pt-6 sm:pb-24 sm:pt-10">
          <SectionHeading
            eyebrow="Recent insights"
            title={category ? "Articles in this category" : "Latest thinking"}
            description={
              category
                ? "Explore articles organised around this topic."
                : "A curated selection of our most recent perspectives and practical advice."
            }
          />

          <nav aria-label="Filter by category" className="mt-12 flex flex-wrap gap-3">
            <Link
              href={buildUrl(undefined, 1)}
              aria-current={category === undefined ? "true" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-[2px] border border-stone bg-white/40 px-4 py-2 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-stone/50",
                category === undefined
                  ? "border-copper bg-copper/10"
                  : "border-stone bg-white/40",
              )}
            >
              All
            </Link>
            {categories.map((categoryItem) => (
              <Link
                key={categoryItem.slug}
                href={buildUrl(categoryItem.slug, 1)}
                aria-current={category === categoryItem.slug ? "true" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-[2px] border border-stone bg-white/40 px-4 py-2 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-stone/50",
                  category === categoryItem.slug
                    ? "border-copper bg-copper/10"
                    : "border-stone bg-white/40",
                )}
              >
                {categoryItem.name}
              </Link>
            ))}
          </nav>

          <ul role="list" className="mt-14 divide-y divide-stone/60">
            {rest.map((post) => (
              <li
                key={post.slug}
                className="grid items-center gap-10 border-b border-stone/40 py-12 lg:grid-cols-[1fr_420px] lg:gap-16"
              >
                <div>
                  {post.categories?.length ? (
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                      {post.categories.map((category) => category.name).join(" · ")}
                    </p>
                  ) : null}
                  <h3 className="mt-3 font-serif text-3xl leading-tight text-navy">
                    <Link
                      href={`/insights/${post.slug}`}
                      className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  {post.excerpt ? (
                    <p className="mt-5 max-w-xl leading-relaxed text-muted">
                      {post.excerpt}
                    </p>
                  ) : null}
                  <PostMeta post={post} className="mt-6 text-sm" />
                </div>
                <MediaImage
                  media={post.featured_image}
                  title={post.title}
                  className="aspect-[16/10] lg:aspect-[21/9]"
                  sizes="(min-width: 1024px) 40vw, 100vw"
                />
              </li>
            ))}
          </ul>

          {meta && meta.last_page > 1 ? (
            <nav
              aria-label="Pagination"
              className="mt-16 flex flex-col items-center gap-3 sm:flex-row sm:gap-6"
            >
              {meta.current_page > 1 ? (
                <Link
                  href={buildUrl(category, meta.current_page - 1)}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-navy/30 bg-transparent text-navy px-6 py-3 font-medium tracking-wide transition-colors hover:border-copper hover:bg-copper/10 hover:text-navy"
                >
                  <span aria-hidden="true">←</span> Previous page
                </Link>
              ) : null}
              <span className="text-sm font-medium text-muted">
                Page {meta.current_page} of {meta.last_page}
              </span>
              {meta.current_page < meta.last_page ? (
                <Link
                  href={buildUrl(category, meta.current_page + 1)}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-navy/30 bg-transparent text-navy px-6 py-3 font-medium tracking-wide transition-colors hover:border-copper hover:bg-copper/10 hover:text-navy"
                >
                  Next page <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </nav>
          ) : null}
        </Container>
      </section>
      ) : null}
    </>
  );
}

export const metadata = {
  title: "Insights — The Pathway Journal",
  description:
    "Perspectives, practical advice and resources to help you navigate your professional journey. Explore the Pathway Journal.",
  alternates: { canonical: "/insights" },
};

export default function InsightsPage({ searchParams = {} }) {
  return (
    <Suspense fallback={<LoadingState message="Loading insights…" />}>
      <InsightsContent searchParams={searchParams} />
    </Suspense>
  );
}
