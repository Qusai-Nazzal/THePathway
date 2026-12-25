import { cache, Suspense } from "react";
import Image from "next/image";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import ClosingCta from "@/components/ui/ClosingCta";
import Container from "@/components/layout/Container";
import LoadingState from "@/components/ui/LoadingState";
import ProseContent from "@/components/ui/ProseContent";

const getAboutPage = cache(async () => {
  try {
    const { getPage } = await import("@/lib/api/content");
    return await getPage("about");
  } catch {
    return null;
  }
});

export async function generateMetadata() {
  const page = await getAboutPage();

  return {
    title: page?.seo_title
      ? { absolute: page.seo_title }
      : page?.title || "About Pathway",
    description:
      page?.seo_description ||
      page?.excerpt ||
      "Pathway is an international career development consultancy helping people make informed, confident decisions about their future.",
    alternates: { canonical: "/about" },
  };
}

const principles = [
  {
    title: "Start where you are",
    text: "Every engagement begins with an honest picture of your current situation — your experience, ambitions, constraints and priorities — without judgement or assumptions.",
  },
  {
    title: "Decide with clarity",
    text: "We explore realistic options together and weigh the trade-offs openly, so important career decisions are informed rather than rushed.",
  },
  {
    title: "Move at a human pace",
    text: "Progress should be sustainable. We focus on practical next steps you can actually take, with support that adapts as your direction evolves.",
  },
];

async function AboutHero() {
  const page = await getAboutPage();

  return (
    <section aria-label="About Pathway introduction">
      <Container className="py-14 sm:py-20 lg:py-24">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "About" },
          ]}
        />
        <div className="mt-10 grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
              <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
              About Pathway
            </p>
            <h1 className="mt-6 font-serif text-5xl leading-[1.05] text-navy sm:text-6xl">
              {page?.title || "About Pathway"}
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
              {page?.excerpt ||
                "An international career development consultancy helping people make informed, confident decisions about their future."}
            </p>
            <div className="mt-10">
              <Button href="/services" size="lg">
                Explore our services
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <div className="relative mx-auto max-w-md sm:max-w-xl lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute inset-0 -translate-x-4 translate-y-4 border-2 border-copper/70"
              />
              <figure className="relative aspect-[3/4] overflow-hidden bg-stone">
                <Image
                  src="/images/about-portrait.jpg"
                  alt="A professional woman in a black blazer holding a laptop in a warm office"
                  fill
                  priority
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  className="object-cover object-[35%_10%]"
                />
              </figure>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

async function AboutCmsBody() {
  const page = await getAboutPage();

  if (!page?.body) {
    return null;
  }

  return (
    <section aria-labelledby="about-more-heading">
      <Container className="py-20 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <h2
              id="about-more-heading"
              className="font-serif text-3xl leading-tight text-navy"
            >
              More about Pathway
            </h2>
          </div>
          <div className="max-w-3xl lg:col-span-8">
            <ProseContent html={page.body} />
          </div>
        </div>
      </Container>
    </section>
  );
}

export default function AboutPage() {
  return (
    <>
      <Suspense
        fallback={
          <Container className="py-20">
            <LoadingState message="Loading Pathway…" />
          </Container>
        }
      >
        <AboutHero />
      </Suspense>

      <section aria-labelledby="purpose-heading" className="border-y border-stone/70 bg-white/50">
        <Container className="py-20 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
                Our purpose
              </p>
              <h2
                id="purpose-heading"
                className="mt-6 font-serif text-4xl leading-[1.12] text-navy sm:text-5xl"
              >
                Helping people decide what&apos;s next — deliberately.
              </h2>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <p className="text-lg leading-relaxed text-muted">
                Pathway exists to provide calm, credible career guidance for
                professionals navigating change: a new direction, a bigger
                role, a return to work, or growth within an organisation.
              </p>
              <p className="mt-5 leading-relaxed text-muted">
                Career decisions are personal, but they do not have to be
                made alone or in the dark. We combine structured reflection
                with practical, professional support — so you can understand
                your options, weigh them honestly, and choose a path that
                fits the life you want to build.
              </p>
              <ul className="mt-8 divide-y divide-stone border-y border-stone">
                {[
                  ["For individuals", "Guidance through transitions, development and important career choices."],
                  ["For organisations", "Thoughtful support for people development and organisational change."],
                  ["For teams", "A calm, external perspective when internal direction is still taking shape."],
                ].map(([title, text]) => (
                  <li key={title} className="py-5">
                    <h3 className="font-serif text-xl text-navy">{title}</h3>
                    <p className="mt-1 leading-relaxed text-muted">{text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <Suspense fallback={null}>
        <AboutCmsBody />
      </Suspense>

      <section aria-labelledby="philosophy-heading" className="bg-parchment">
        <Container className="py-20 sm:py-24 lg:py-28">
          <div className="grid gap-14 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-32">
                <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                  <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
                  Our philosophy
                </p>
                <h2
                  id="philosophy-heading"
                  className="mt-6 font-serif text-4xl leading-[1.12] text-navy sm:text-5xl"
                >
                  Guidance with a human pace.
                </h2>
                <p className="mt-6 leading-relaxed text-muted">
                  Careers are built over years, not resolved in a single
                  conversation. Our principles keep the focus on the person
                  behind the plan.
                </p>
              </div>
            </div>
            <div className="lg:col-span-7 lg:col-start-6">
              <ol className="divide-y divide-stone border-y border-stone">
                {principles.map((principle, index) => (
                  <li key={principle.title} className="grid gap-4 py-8 sm:grid-cols-[4rem_1fr]">
                    <span aria-hidden="true" className="font-serif text-3xl text-copper">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3 className="font-serif text-2xl leading-snug text-navy">
                        {principle.title}
                      </h3>
                      <p className="mt-2 max-w-xl leading-relaxed text-muted">
                        {principle.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Container>
      </section>

      <ClosingCta
        title={
          <>
            Not sure where to <span className="text-copper">begin?</span>
          </>
        }
        description="Start with a conversation about where you are and where you hope to be — we will help you find a thoughtful next step."
        primary={{ label: "Explore our services", href: "/services" }}
        secondary={{ label: "Get in touch", href: "/contact" }}
      />
    </>
  );
}
