import { Suspense } from "react";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import SectionHeading from "@/components/ui/SectionHeading";
import { getPosts, getServices } from "@/lib/api/content";
import { formatDate } from "@/lib/utils";

const principles = [
  {
    title: "Clarity",
    text: "A clear understanding of where you are, and where you could go next.",
  },
  {
    title: "Confidence",
    text: "Supportive, professional guidance at every stage of transition.",
  },
  {
    title: "Momentum",
    text: "Practical forward movement, paced around people and organisations.",
  },
];

async function ServicesSection() {
  let services = [];
  let failed = false;

  try {
    services = await getServices();
  } catch {
    failed = true;
  }

  return (
    <section id="services" aria-label="Services" className="scroll-mt-28">
      <Container className="py-20 sm:py-24">
        <SectionHeading
          eyebrow="What we do"
          title="Services"
          description="Consultancy services published by the Pathway team."
        />

        <div className="mt-12">
          {failed ? (
            <ErrorState
              title="Services unavailable"
              message="We could not load our services right now. Please try again shortly."
            />
          ) : services.length === 0 ? (
            <EmptyState
              title="No services published yet"
              message="Our services will appear here once they are published."
            />
          ) : (
            <ol className="divide-y divide-stone border-y border-stone">
              {services.map((service, index) => (
                <li
                  key={service.slug}
                  className="grid gap-4 py-8 md:grid-cols-[4rem_1fr] md:gap-8"
                >
                  <span aria-hidden="true" className="font-serif text-2xl text-copper">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="font-serif text-2xl leading-snug text-navy sm:text-3xl">
                      {service.title}
                    </h3>
                    {service.excerpt ? (
                      <p className="mt-3 max-w-2xl leading-relaxed text-muted">
                        {service.excerpt}
                      </p>
                    ) : null}
                    {service.categories?.length ? (
                      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        {service.categories.map((category) => category.name).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Container>
    </section>
  );
}

async function InsightsSection() {
  let posts = [];
  let failed = false;

  try {
    const result = await getPosts({ per_page: 3 });
    posts = result.posts;
  } catch {
    failed = true;
  }

  return (
    <section
      id="insights"
      aria-label="Insights"
      className="scroll-mt-28 border-y border-stone/70 bg-white/50"
    >
      <Container className="py-20 sm:py-24">
        <SectionHeading
          eyebrow="From the journal"
          title="Latest insights"
          description="Recent articles from the Pathway team."
        />

        <div className="mt-12">
          {failed ? (
            <ErrorState
              title="Insights unavailable"
              message="We could not load our latest insights right now. Please try again shortly."
            />
          ) : posts.length === 0 ? (
            <EmptyState
              title="No insights published yet"
              message="Articles will appear here once they are published."
            />
          ) : (
            <div className="grid gap-10 md:grid-cols-3">
              {posts.map((post) => (
                <article key={post.slug} className="border-t-2 border-copper pt-6">
                  {post.categories?.length ? (
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                      {post.categories.map((category) => category.name).join(" · ")}
                    </p>
                  ) : null}
                  <h3 className="mt-3 font-serif text-2xl leading-snug text-navy">
                    {post.title}
                  </h3>
                  {post.excerpt ? (
                    <p className="mt-3 leading-relaxed text-muted line-clamp-3">
                      {post.excerpt}
                    </p>
                  ) : null}
                  <p className="mt-5 text-sm text-muted">
                    {formatDate(post.published_at)}
                    {post.author?.name ? ` · ${post.author.name}` : ""}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-stone/70" aria-label="Introduction">
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 48 48"
          className="pointer-events-none absolute -right-10 top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 text-copper opacity-15 lg:block"
        >
          <path
            d="M7 40 H18 L26 28 L31 32 L41 14"
            fill="none"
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

        <Container className="relative py-20 sm:py-28 lg:py-32">
          <div className="grid items-end gap-16 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
                International career development
              </p>
              <h1 className="mt-6 font-serif text-5xl leading-[1.05] text-navy sm:text-6xl lg:text-7xl">
                Your next chapter,
                <span className="block text-copper">thoughtfully guided.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                Pathway is an international career development consultancy
                supporting professionals and organisations through transitions,
                growth, and new opportunities.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Button href="#services" size="lg">
                  Explore services
                </Button>
                <Button href="#insights" variant="secondary" size="lg">
                  Read insights
                </Button>
              </div>
            </div>

            <ol className="hidden space-y-10 lg:block" aria-label="Our approach">
              {principles.map((principle, index) => (
                <li key={principle.title} className="border-l-2 border-copper/60 pl-6">
                  <p className="font-serif text-sm tracking-[0.2em] text-copper">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl text-navy">{principle.title}</h2>
                  <p className="mt-2 leading-relaxed text-muted">{principle.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </section>

      <Suspense
        fallback={
          <Container className="py-20">
            <LoadingState message="Loading services…" />
          </Container>
        }
      >
        <ServicesSection />
      </Suspense>

      <Suspense
        fallback={
          <Container className="py-20">
            <LoadingState message="Loading insights…" />
          </Container>
        }
      >
        <InsightsSection />
      </Suspense>
    </>
  );
}
