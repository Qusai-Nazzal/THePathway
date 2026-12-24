import { Suspense } from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import ClosingCta from "@/components/ui/ClosingCta";
import Container from "@/components/layout/Container";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import MediaImage from "@/components/ui/MediaImage";
import SectionHeading from "@/components/ui/SectionHeading";
import { getServices } from "@/lib/api/content";

export const metadata = {
  title: "Services",
  description:
    "Explore Pathway's career development and guidance services for professionals and organisations.",
  alternates: { canonical: "/services" },
};

function plainExcerpt(item) {
  if (item.excerpt) {
    return item.excerpt;
  }

  if (!item.body) {
    return "";
  }

  const text = item.body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

  return text.length > 220 ? `${text.slice(0, 217).trimEnd()}…` : text;
}

function CategoryLabels({ categories }) {
  if (!categories?.length) {
    return null;
  }

  return (
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
      {categories.map((category) => category.name).join(" · ")}
    </p>
  );
}

async function ServicesList() {
  let services = [];
  let failed = false;

  try {
    services = await getServices();
  } catch {
    failed = true;
  }

  if (failed) {
    return (
      <ErrorState
        title="Services unavailable"
        message="We could not load our services right now. Please try again shortly."
      />
    );
  }

  if (services.length === 0) {
    return (
      <EmptyState
        title="No services published yet"
        message="Our services will appear here once they are published. Please check back soon."
      />
    );
  }

  const [featured, ...rest] = services;

  return (
    <>
      <article className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <CategoryLabels categories={featured.categories} />
          <h2 className="mt-3 font-serif text-4xl leading-tight text-navy sm:text-5xl">
            <Link
              href={`/services/${featured.slug}`}
              className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
            >
              {featured.title}
            </Link>
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            {plainExcerpt(featured)}
          </p>
          <div className="mt-8">
            <Button href={`/services/${featured.slug}`} variant="secondary">
              Discover this service
            </Button>
          </div>
        </div>
        <MediaImage
          media={featured.featured_image}
          title={featured.title}
          className="aspect-[4/3]"
          sizes="(min-width: 1024px) 50vw, 100vw"
        />
      </article>

      {rest.map((service, index) => (
        <article
          key={service.slug}
          className="grid items-center gap-10 border-t border-stone pt-14 lg:mt-14 lg:grid-cols-2 lg:gap-16"
        >
          <MediaImage
            media={service.featured_image}
            title={service.title}
            className={`aspect-[16/10] ${index % 2 === 1 ? "lg:order-2" : ""}`}
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
          <div className={index % 2 === 1 ? "lg:order-1" : ""}>
            <CategoryLabels categories={service.categories} />
            <h2 className="mt-3 font-serif text-3xl leading-tight text-navy sm:text-4xl">
              <Link
                href={`/services/${service.slug}`}
                className="underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
              >
                {service.title}
              </Link>
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-muted">
              {plainExcerpt(service)}
            </p>
            <p className="mt-6">
              <Link
                href={`/services/${service.slug}`}
                className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
              >
                Discover this service
                <span aria-hidden="true" className="ml-2 text-copper">→</span>
              </Link>
            </p>
          </div>
        </article>
      ))}
    </>
  );
}

const choosingSteps = [
  {
    title: "Start with a conversation",
    text: "Tell us where you are now and what feels uncertain. There is no commitment in describing your situation clearly.",
  },
  {
    title: "Describe what you are working towards",
    text: "A new role, a promotion, a change of direction or developing your team — the clearer the ambition, the better the fit.",
  },
  {
    title: "We will suggest a suitable service",
    text: "We will point you towards the support that best matches your goals, and be straightforward if we are not the right fit.",
  },
];

export default function ServicesPage() {
  return (
    <>
      <section aria-labelledby="services-heading" className="relative overflow-hidden bg-navy text-ivory">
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
              { label: "Services" },
            ]}
          />
          <p className="mt-10 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            Services
          </p>
          <h1
            id="services-heading"
            className="mt-6 max-w-3xl font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl"
          >
            Support for the <span className="text-copper">steps ahead.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/75">
            Practical career development and guidance services for
            professionals and organisations approaching change with intent.
          </p>
        </Container>
      </section>

      <section aria-label="All services">
        <Container className="py-20 sm:py-24">
          <Suspense
            fallback={<LoadingState message="Loading services…" />}
          >
            <ServicesList />
          </Suspense>
        </Container>
      </section>

      <section aria-labelledby="choosing-heading" className="bg-parchment">
        <Container className="py-20 sm:py-24">
          <SectionHeading
            eyebrow="Getting started"
            title="Choosing the right starting point"
            description="You do not need to have everything figured out before you get in touch. A short conversation is usually enough to identify a sensible place to begin."
          />
          <ol className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
            {choosingSteps.map((step, index) => (
              <li key={step.title} className="border-t-2 border-copper pt-8">
                <span aria-hidden="true" className="font-serif text-4xl text-copper">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-serif text-2xl leading-snug text-navy">
                  {step.title}
                </h3>
                <p className="mt-3 leading-relaxed text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <ClosingCta
        title={
          <>
            Not sure which service <span className="text-copper">fits?</span>
          </>
        }
        description="Describe your situation and we will suggest the most suitable starting point — honestly and without obligation."
        primary={{ label: "Get in touch", href: "#contact" }}
        secondary={{ label: "More about Pathway", href: "/about" }}
      />
    </>
  );
}
