import { cache, Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import MediaImage from "@/components/ui/MediaImage";
import ProseContent from "@/components/ui/ProseContent";
import { formatDate } from "@/lib/utils";
import { ApiError } from "@/lib/api/client";
import { getPost, getPosts } from "@/lib/api/content";

const getPostCached = cache((slug) => getPost(slug));

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const post = await getPostCached(slug);

    return {
      title: post.seo_title
        ? { absolute: post.seo_title }
        : post.title,
      description:
        post.seo_description ||
        post.excerpt ||
        "An article from the Pathway Journal on career development and professional guidance.",
      alternates: { canonical: `/insights/${slug}` },
      openGraph: {
        title: post.seo_title || post.title,
        description:
          post.seo_description ||
          post.excerpt ||
          "An article from the Pathway Journal on career development and professional guidance.",
        type: "article",
        publishedTime: post.published_at || undefined,
        authors: post.author ? [post.author.name] : undefined,
        images: post.featured_image
          ? [
              {
                url: post.featured_image.url,
                alt: post.featured_image.alt_text || post.title,
              },
            ]
          : undefined,
      },
    };
  } catch {
    return {
      title: "Article not found",
      description: "This Pathway Journal article could not be found.",
    };
  }
}

function relatedPosts(posts, current) {
  return posts
    .filter((candidate) => candidate.slug !== current.slug)
    .slice(0, 3);
}

function PostMeta({ post }) {
  if (!post.author && !post.published_at) {
    return null;
  }

  return (
    <p className="mt-9 text-sm">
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

async function ArticleContent({ params }) {
  const { slug } = await params;

  let post = null;
  let failed = false;

  try {
    post = await getPostCached(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }

    failed = true;
  }

  if (failed) {
    return (
      <Container className="py-20">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Insights", href: "/insights" },
          ]}
        />
        <div className="mt-10">
          <ErrorState
            title="Article unavailable"
            message="We could not load this article right now. Please try again shortly, or explore our other insights."
            action={
              <Button href="/insights" variant="secondary">
                View all insights
              </Button>
            }
          />
        </div>
      </Container>
    );
  }

  let related = [];
  try {
    const { posts } = await getPosts({ page: 1, per_page: 12 });

    related = relatedPosts(posts, post);
  } catch {
    related = [];
  }

  return (
    <>
      <Container className="pt-10 sm:pt-14">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Insights", href: "/insights" },
            { label: post.title },
          ]}
        />

        <article aria-labelledby="article-heading" className="mt-10 max-w-4xl">
          {post.categories?.length ? (
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              {post.categories.map((category) => category.name).join(" · ")}
            </p>
          ) : null}
          <h1
            id="article-heading"
            className="mt-5 font-serif text-5xl leading-[1.05] text-navy sm:text-6xl"
          >
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-muted">
              {post.excerpt}
            </p>
          ) : null}
          <PostMeta post={post} />
          <div className="mt-10 flex flex-wrap gap-4">
            <Button href="/contact" variant="secondary">
              Get in touch
            </Button>
            <Button href="/insights" variant="ghost">
              Back to insights
            </Button>
          </div>
        </article>

        {post.featured_image ? (
          <MediaImage
            media={post.featured_image}
            title={post.title}
            priority
            className="mt-12 aspect-[16/10] lg:aspect-[21/9]"
            sizes="(min-width: 1280px) 80rem, 100vw"
          />
        ) : null}
      </Container>

      <Container className="py-16 sm:py-20">
        <div className="max-w-2xl mx-auto">
          {post.body ? (
            <ProseContent html={post.body} />
          ) : (
            <EmptyState
              title="Full article coming soon"
              message="The full text of this article will be published here shortly."
            />
          )}
        </div>

        {related.length > 0 ? (
          <section aria-labelledby="related-heading" className="mt-20 border-t border-stone/60 pt-16">
            <h2
              id="related-heading"
              className="font-serif text-3xl leading-tight text-navy"
            >
              You might also like
            </h2>
            <ul role="list" className="mt-8 divide-y divide-stone/60">
              {related.map((candidate) => (
                <li
                  key={candidate.slug}
                  className="grid items-center gap-8 border-b border-stone/40 py-10 lg:grid-cols-[1fr_420px] lg:gap-16 first:pt-10 last:border-b-0"
                >
                  <div>
                      {candidate.categories?.length ? (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                          {candidate.categories
                            .map((category) => category.name)
                            .join(" · ")}
                        </p>
                      ) : null}
                      <h3 className="mt-2 font-serif text-2xl leading-snug text-navy">
                        <Link
                          href={`/insights/${candidate.slug}`}
                          className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                        >
                          {candidate.title}
                        </Link>
                      </h3>
                      {candidate.excerpt ? (
                        <p className="mt-3 leading-relaxed text-muted">
                          {candidate.excerpt}
                        </p>
                      ) : null}
                      <p className="mt-4">
                        <Link
                          href={`/insights/${candidate.slug}`}
                          className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy"
                        >
                          Read article
                          <span aria-hidden="true" className="ml-2 text-copper">→</span>
                        </Link>
                      </p>
                  </div>
                  <MediaImage
                    media={candidate.featured_image}
                    title={candidate.title}
                    className="aspect-[16/10] lg:aspect-[21/9]"
                    sizes="(min-width: 1024px) 40vw, 100vw"
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </Container>
    </>
  );
}

export default function ArticlePage({ params }) {
  return (
    <Suspense
      fallback={
        <Container className="py-20">
          <LoadingState message="Loading article…" />
        </Container>
      }
    >
      <ArticleContent params={params} />
    </Suspense>
  );
}
