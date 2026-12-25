import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadingState from "@/components/ui/LoadingState";
import MediaImage from "@/components/ui/MediaImage";
import ProseContent from "@/components/ui/ProseContent";
import { ApiError } from "@/lib/api/client";
import { getService, getServices } from "@/lib/api/content";

const getServiceCached = cache((slug) => getService(slug));
const getServicesCached = cache(() => getServices());

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const service = await getServiceCached(slug);

    return {
      title: service.seo_title
        ? { absolute: service.seo_title }
        : service.title,
      description:
        service.seo_description ||
        service.excerpt ||
        "Career development and guidance services from Pathway.",
      alternates: { canonical: `/services/${slug}` },
    };
  } catch {
    return {
      title: "Service not found",
      description: "This Pathway service could not be found.",
    };
  }
}

function relatedServices(services, service) {
  const currentCategories = new Set(
    (service.categories ?? []).map((category) => category.slug),
  );

  return services
    .filter((candidate) => candidate.slug !== service.slug)
    .map((candidate, index) => ({
      candidate,
      index,
      shared: (candidate.categories ?? []).filter((category) =>
        currentCategories.has(category.slug),
      ).length,
    }))
    .sort((a, b) => b.shared - a.shared || a.index - b.index)
    .slice(0, 3)
    .map(({ candidate }) => candidate);
}

async function ServiceDetailContent({ params }) {
  const { slug } = await params;

  let service = null;
  let failed = false;

  try {
    service = await getServiceCached(slug);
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
            { label: "Services", href: "/services" },
          ]}
        />
        <div className="mt-10">
          <ErrorState
            title="Service unavailable"
            message="We could not load this service right now. Please try again shortly, or explore our other services."
            action={
              <Button href="/services" variant="secondary">
                View all services
              </Button>
            }
          />
        </div>
      </Container>
    );
  }

  let related = [];
  try {
    related = relatedServices(await getServicesCached(), service);
  } catch {
    related = [];
  }

  return (
    <>
      <Container className="pt-10 sm:pt-14">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Services", href: "/services" },
            { label: service.title },
          ]}
        />

        <header className="mt-10 max-w-4xl">
          {service.categories?.length ? (
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              {service.categories.map((category) => category.name).join(" · ")}
            </p>
          ) : null}
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] text-navy sm:text-6xl">
            {service.title}
          </h1>
          {service.excerpt ? (
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-muted">
              {service.excerpt}
            </p>
          ) : null}
          <div className="mt-9 flex flex-wrap gap-4">
            <Button href="/contact">Get in touch</Button>
            <Button href="/services" variant="secondary">
              Explore all services
            </Button>
          </div>
        </header>

        <MediaImage
          media={service.featured_image}
          title={service.title}
          priority
          className="mt-12 aspect-[16/10] lg:aspect-[21/9]"
          sizes="100vw"
        />
      </Container>

      <Container className="py-16 sm:py-20">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
          <article aria-label={service.title} className="lg:col-span-8">
            {service.body ? (
              <ProseContent html={service.body} />
            ) : (
              <EmptyState
                title="Full details coming soon"
                message="Further information about this service will be published here shortly."
              />
            )}
          </article>

          <aside className="space-y-8 lg:col-span-4">
            <div className="bg-navy p-8 text-ivory lg:sticky lg:top-32">
              <h2 className="font-serif text-2xl leading-snug">
                Talk to us about your next step
              </h2>
              <p className="mt-3 leading-relaxed text-ivory/75">
                Share a little about your goals and current situation, and we
                will help you think through the right next step.
              </p>
              <div className="mt-6">
                <Button href="/contact" variant="ivory">
                  Get in touch
                </Button>
              </div>
            </div>

            <div className="border border-stone bg-white/50 p-8">
              <h2 className="font-serif text-2xl text-navy">Related services</h2>
              {related.length > 0 ? (
                <ul className="mt-5 divide-y divide-stone">
                  {related.map((candidate) => (
                    <li key={candidate.slug} className="py-4 first:pt-0 last:pb-0">
                      <h3 className="font-medium leading-snug">
                        <Link
                          href={`/services/${candidate.slug}`}
                          className="text-navy underline-offset-4 transition-colors hover:underline hover:decoration-copper hover:decoration-2"
                        >
                          {candidate.title}
                        </Link>
                      </h3>
                      {candidate.categories?.length ? (
                        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                          {candidate.categories.map((category) => category.name).join(" · ")}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-5">
                <Link
                  href="/services"
                  className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy"
                >
                  View all services
                </Link>
              </p>
            </div>
          </aside>
        </div>
      </Container>
    </>
  );
}

export default function ServiceDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <Container className="py-20">
          <LoadingState message="Loading service…" />
        </Container>
      }
    >
      <ServiceDetailContent params={params} />
    </Suspense>
  );
}
