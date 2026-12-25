import { Suspense } from "react";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import LoadingState from "@/components/ui/LoadingState";
import SectionHeading from "@/components/ui/SectionHeading";
import { getPublicSettings } from "@/lib/api/content";

export const metadata = {
  title: "Contact",
  description:
    "Get in touch with Pathway to talk through your career direction, professional development goals, or organisational needs.",
  alternates: { canonical: "/contact" },
};

async function ContactDetails() {
  let settings = {};

  try {
    settings = await getPublicSettings();
  } catch {
    settings = {};
  }

  const email = settings.contact_email;
  const phone = settings.contact_phone;

  return (
    <section aria-labelledby="contact-details-heading">
      <Container className="py-16 sm:py-20 lg:py-24">
        <div className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow="Getting in touch"
              title="Tell us where you are — and where you hope to be"
              description="A short message is usually enough to begin. Describe your current situation, what you are working towards, and any questions you already have."
            />
            <div className="mt-10 flex flex-wrap gap-4">
              <Button href="/services" variant="secondary">
                Explore our services
              </Button>
              <Button href="/about" variant="ghost">
                More about Pathway
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <h2
              id="contact-details-heading"
              className="font-serif text-3xl leading-tight text-navy"
            >
              Contact details
            </h2>
            {email || phone ? (
              <ul className="mt-6 divide-y divide-stone border-y border-stone">
                {email ? (
                  <li className="py-6">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                      Email
                    </h3>
                    <p className="mt-2">
                      <a
                        href={`mailto:${email}`}
                        className="text-lg font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
                      >
                        {email}
                      </a>
                    </p>
                  </li>
                ) : null}
                {phone ? (
                  <li className="py-6">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                      Phone
                    </h3>
                    <p className="mt-2">
                      <a
                        href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                        className="text-lg font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
                      >
                        {phone}
                      </a>
                    </p>
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-6 max-w-xl leading-relaxed text-muted">
                Reach out through the pathways below and a member of our team
                will respond personally.
              </p>
            )}
            <p className="mt-6 max-w-xl leading-relaxed text-muted">
              In your message, it helps to share where you are now, what feels
              uncertain or important, and the kind of support you are looking
              for — there is no need to have everything figured out first.
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default function ContactPage() {
  return (
    <>
      <section
        aria-labelledby="contact-heading"
        className="relative overflow-hidden bg-navy text-ivory"
      >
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
              { label: "Contact" },
            ]}
          />
          <p className="mt-10 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            Contact
          </p>
          <h1
            id="contact-heading"
            className="mt-6 max-w-3xl font-serif text-5xl leading-[1.05] sm:text-6xl lg:text-7xl"
          >
            Start with a <span className="text-copper">conversation.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/75">
            Tell us where you are and where you hope to be. We will help you
            identify a thoughtful, practical next step.
          </p>
        </Container>
      </section>

      <Suspense fallback={<LoadingState message="Loading contact details…" />}>
        <ContactDetails />
      </Suspense>
    </>
  );
}
