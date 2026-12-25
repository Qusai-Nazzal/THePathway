import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import SectionHeading from "@/components/ui/SectionHeading";
import { getPosts, getServices } from "@/lib/api/content";
import { formatDate } from "@/lib/utils";

export const metadata = {
  title: { absolute: "Pathway — International Career Development" },
  description:
    "Practical career guidance, professional resources and support to help you move forward with clarity and confidence.",
  alternates: { canonical: "/" },
};

const philosophySteps = [
  {
    title: "Understand where you are",
    text: "An honest reflection on your experience, strengths and ambitions — without judgement or assumptions.",
  },
  {
    title: "Clarify where you could go",
    text: "Realistic options and honest trade-offs, so important decisions are informed rather than rushed.",
  },
  {
    title: "Move with support",
    text: "Practical next steps, paced around real life — with guidance you can return to as things change.",
  },
];

function plainExcerpt(item) {
  if (item.excerpt) {
    return item.excerpt;
  }

  if (!item.body) {
    return "";
  }

  const text = item.body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

  return text.length > 180 ? `${text.slice(0, 177).trimEnd()}…` : text;
}

function PathMotif({ className }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 48 48"
      fill="none"
      className={className}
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
  );
}

function DecorativeImagePanel({ alt, label }) {
  return (
    <div className="relative flex h-full min-h-64 items-end overflow-hidden bg-parchment p-6">
      <PathMotif className="absolute -bottom-8 -right-4 h-48 w-48 text-copper opacity-40" />
      <p className="relative text-sm text-muted">
        <span className="sr-only">{alt}</span>
        <span aria-hidden="true">{label}</span>
      </p>
    </div>
  );
}

async function ServicesSection() {
  let services = [];
  let failed = false;

  try {
    services = await getServices();
  } catch {
    failed = true;
  }

  const featured = services[0];
  const rest = services.slice(1, 4);

  return (
    <section id="services" aria-label="Services" className="scroll-mt-28">
      <Container className="py-20 sm:py-24 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="What we do"
            title="Services"
            description="Consultancy services published by the Pathway team."
          />
          <Button href="/services" variant="ghost" className="shrink-0">
            View all services
          </Button>
        </div>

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
            <>
              <article className="grid items-center gap-10 border-t-2 border-copper pt-10 lg:grid-cols-2 lg:gap-16">
                <div className="relative aspect-[4/3] overflow-hidden bg-stone">
                  {featured.featured_image?.url ? (
                    <Image
                      src={featured.featured_image.url}
                      alt={featured.featured_image.alt_text || featured.title}
                      fill
                      sizes="(min-width: 1024px) 50vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <DecorativeImagePanel
                      alt={`${featured.title} image`}
                      label={featured.title}
                    />
                  )}
                </div>
                <div>
                  {featured.categories?.length ? (
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                      {featured.categories.map((category) => category.name).join(" · ")}
                    </p>
                  ) : null}
                  <h3 className="mt-3 font-serif text-3xl leading-snug text-navy sm:text-4xl">
                    <Link
                      href={`/services/${featured.slug}`}
                      className="underline-offset-4 transition-colors hover:text-navy hover:underline hover:decoration-copper hover:decoration-2"
                    >
                      {featured.title}
                    </Link>
                  </h3>
                  <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
                    {plainExcerpt(featured)}
                  </p>
                  <div className="mt-7">
                    <Button href={`/services/${featured.slug}`} variant="secondary">
                      Explore this service
                    </Button>
                  </div>
                </div>
              </article>

              {rest.length > 0 ? (
                <ol className="mt-16 divide-y divide-stone border-y border-stone">
                  {rest.map((service, index) => (
                    <li
                      key={service.slug}
                      className="grid gap-3 py-8 md:grid-cols-[4rem_1fr_auto] md:items-baseline md:gap-8"
                    >
                      <span aria-hidden="true" className="font-serif text-2xl text-copper">
                        {String(index + 2).padStart(2, "0")}
                      </span>
                      <div>
                        <h3 className="font-serif text-2xl leading-snug text-navy sm:text-3xl">
                          <Link
                            href={`/services/${service.slug}`}
                            className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                          >
                            {service.title}
                            <span aria-hidden="true" className="ml-2 text-copper">
                              →
                            </span>
                          </Link>
                        </h3>
                        <p className="mt-2 max-w-2xl leading-relaxed text-muted">
                          {plainExcerpt(service)}
                        </p>
                        {service.categories?.length ? (
                          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                            {service.categories.map((category) => category.name).join(" · ")}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}
            </>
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

  const featured = posts[0];
  const supporting = posts.slice(1);

  return (
    <section
      id="insights"
      aria-label="Insights"
      className="scroll-mt-28 border-y border-stone/70 bg-parchment"
    >
      <Container className="py-20 sm:py-24 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="From the journal"
            title="Latest insights"
            description="Recent articles from the Pathway team."
          />
          <Button href="/insights" variant="ghost" className="shrink-0">
            View all insights
          </Button>
        </div>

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
            <>
              <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
                <div className="relative aspect-[4/3] overflow-hidden bg-stone">
                  {featured.featured_image?.url ? (
                    <Link href={`/insights/${featured.slug}`} aria-label={`Read: ${featured.title}`} className="block h-full w-full">
                      <Image
                        src={featured.featured_image.url}
                        alt={featured.featured_image.alt_text || featured.title}
                        fill
                        sizes="(min-width: 1024px) 50vw, 100vw"
                        className="object-cover transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </Link>
                  ) : (
                    <DecorativeImagePanel
                      alt={`${featured.title} image`}
                      label={featured.title}
                    />
                  )}
                </div>
                <div>
                  {featured.categories?.length ? (
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                      {featured.categories.map((category) => category.name).join(" · ")}
                    </p>
                  ) : null}
                  <h3 className="mt-3 font-serif text-3xl leading-snug text-navy sm:text-4xl">
                    <Link
                      href={`/insights/${featured.slug}`}
                      className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                    >
                      {featured.title}
                    </Link>
                  </h3>
                  <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">
                    {plainExcerpt(featured)}
                  </p>
                  <p className="mt-6 text-sm text-muted">
                    {formatDate(featured.published_at)}
                    {featured.author?.name ? ` · ${featured.author.name}` : ""}
                  </p>
                </div>
              </article>

              {supporting.length > 0 ? (
                <div className="mt-16 grid gap-10 border-t border-stone pt-12 md:grid-cols-2">
                  {supporting.map((post) => (
                    <article key={post.slug}>
                      {post.featured_image?.url ? (
                        <div className="relative mb-6 aspect-[16/9] overflow-hidden bg-stone">
                          <Link href={`/insights/${post.slug}`} aria-label={`Read: ${post.title}`} className="block h-full w-full">
                            <Image
                              src={post.featured_image.url}
                              alt={post.featured_image.alt_text || post.title}
                              fill
                              sizes="(min-width: 768px) 50vw, 100vw"
                              className="object-cover transition-transform duration-500 hover:scale-[1.03]"
                            />
                          </Link>
                        </div>
                      ) : null}
                      {post.categories?.length ? (
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                          {post.categories.map((category) => category.name).join(" · ")}
                        </p>
                      ) : null}
                      <h3 className="mt-2 font-serif text-2xl leading-snug text-navy">
                        <Link
                          href={`/insights/${post.slug}`}
                          className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                        >
                          {post.title}
                        </Link>
                      </h3>
                      <p className="mt-3 leading-relaxed text-muted line-clamp-3">
                        {plainExcerpt(post)}
                      </p>
                      <p className="mt-4 text-sm text-muted">
                        {formatDate(post.published_at)}
                        {post.author?.name ? ` · ${post.author.name}` : ""}
                      </p>
                    </article>
                  ))}
                </div>
              ) : null}
            </>
          )}
        </div>
      </Container>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden" aria-label="Introduction">
        <PathMotif className="pointer-events-none absolute -right-16 -top-10 h-96 w-96 text-copper opacity-10" />
        <Container className="relative py-16 sm:py-24 lg:py-28">
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
                Career development &amp; guidance
              </p>
              <h1 className="mt-7 font-serif text-[2.9rem] leading-[1.04] text-navy sm:text-6xl lg:text-7xl">
                <span className="block">Your next chapter</span>
                <span className="block">starts with the</span>
                <span className="block text-copper">right direction.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
                Practical career guidance, professional resources and support
                to help you move forward with clarity and confidence.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Button href="/services" size="lg">
                  Explore our services
                </Button>
                <Button href="/contact" variant="secondary" size="lg">
                  Get in touch
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <div className="relative mx-auto max-w-md sm:max-w-xl lg:max-w-none">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 translate-x-4 translate-y-4 border-2 border-copper/70"
                />
                <figure className="relative aspect-[3/4] overflow-hidden bg-stone">
                  <Image
                    src="/images/hero-consultant.jpg"
                    alt="A professional woman in a blazer working on a laptop in a modern office"
                    fill
                    priority
                    sizes="(min-width: 1024px) 42vw, 100vw"
                    className="object-cover object-[65%_12%]"
                  />
                </figure>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Introduction */}
      <section aria-labelledby="introduction-heading" className="bg-parchment">
        <Container className="py-20 sm:py-24 lg:py-28">
          <div className="grid items-start gap-14 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
                Who we are
              </p>
              <h2
                id="introduction-heading"
                className="mt-6 font-serif text-4xl leading-[1.12] text-navy sm:text-5xl"
              >
                Careers rarely move in straight lines. We help you find the
                direction in yours.
              </h2>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">
                Pathway is an international career development consultancy.
                We work with professionals at moments of change — new
                ambitions, fresh directions, and the decisions in between —
                offering calm, practical guidance grounded in experience.
              </p>
              <p className="mt-5 max-w-xl leading-relaxed text-muted">
                Whether you are shaping your next role, developing your
                organisation&apos;s people, or simply unsure where to begin,
                our role is to help you think clearly, choose deliberately,
                and move forward with confidence.
              </p>
              <div className="mt-9">
                <Button href="#philosophy" variant="ghost">
                  Discover our philosophy
                </Button>
              </div>
            </div>

            <figure className="lg:col-span-5 lg:col-start-8 lg:mt-20">
              <div className="relative aspect-[16/10] overflow-hidden bg-stone">
                <Image
                  src="/images/intro-clarity.jpg"
                  alt="A woman holding her glasses while looking thoughtfully at a laptop by a window"
                  fill
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  className="object-cover object-[35%_25%]"
                />
              </div>
              <figcaption className="mt-4 text-sm leading-relaxed text-muted">
                Clarity often begins with a quieter moment — time to see your
                options properly.
              </figcaption>
            </figure>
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

      {/* Philosophy */}
      <section
        id="philosophy"
        aria-labelledby="philosophy-heading"
        className="relative scroll-mt-28 overflow-hidden bg-navy text-ivory"
      >
        <PathMotif className="pointer-events-none absolute -bottom-24 -right-12 h-96 w-96 text-copper opacity-20" />
        <Container className="relative py-24 sm:py-28 lg:py-32">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            How we work
          </p>
          <h2
            id="philosophy-heading"
            className="mt-6 max-w-3xl font-serif text-4xl leading-[1.1] sm:text-5xl lg:text-6xl"
          >
            Direction first.
            <span className="block text-copper">Then momentum.</span>
          </h2>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/75">
            Good career decisions are rarely rushed. Our approach is a calm,
            structured path from reflection to action — at a pace that
            respects the person and the ambition behind the plan.
          </p>

          <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10">
            {philosophySteps.map((step, index) => (
              <li key={step.title} className="border-t border-ivory/20 pt-8">
                <span aria-hidden="true" className="font-serif text-5xl text-copper">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-serif text-2xl leading-snug">{step.title}</h3>
                <p className="mt-3 leading-relaxed text-ivory/70">{step.text}</p>
              </li>
            ))}
          </ol>

          <p className="mt-20 max-w-3xl border-t border-ivory/15 pt-10 font-serif text-2xl leading-snug text-ivory sm:text-3xl">
            Progress rarely needs more noise. It needs direction.
          </p>
        </Container>
      </section>

      <Suspense
        fallback={
          <Container className="py-20">
            <LoadingState message="Loading insights…" />
          </Container>
        }
      >
        <InsightsSection />
      </Suspense>

      {/* Closing CTA */}
      <section aria-labelledby="cta-heading" className="relative overflow-hidden bg-navy text-ivory">
        <PathMotif className="pointer-events-none absolute -left-16 top-1/2 h-80 w-80 -translate-y-1/2 text-copper opacity-15" />
        <Container className="relative py-24 sm:py-28 lg:py-32">
          <div className="grid items-end gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
                <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
                Begin the conversation
              </p>
              <h2
                id="cta-heading"
                className="mt-6 font-serif text-4xl leading-[1.08] sm:text-5xl lg:text-6xl"
              >
                Start with a <span className="text-copper">conversation.</span>
              </h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/75">
                Tell us where you are and where you hope to be. We will help
                you identify a thoughtful, practical next step.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Button href="/contact" variant="ivory" size="lg">
                  Get in touch
                </Button>
                <Button href="/services" variant="outlineLight" size="lg">
                  Explore our services
                </Button>
              </div>
            </div>
            <div className="hidden lg:col-span-3 lg:col-start-10 lg:block">
              <PathMotif className="h-44 w-44 text-copper" />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
