import { Suspense } from "react";
import Link from "next/link";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Container from "@/components/layout/Container";
import ContactForm from "@/components/contact/ContactForm";
import LoadingState from "@/components/ui/LoadingState";
import SectionHeading from "@/components/ui/SectionHeading";
import { isPrerenderPostponeError } from "@/lib/api/client";
import { getPublicSettings } from "@/lib/api/content";

export const metadata = {
  title: "Contact",
  description:
    "Get in touch with Pathway to talk through your career direction, professional development goals, or organisational needs.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact | Pathway",
    description:
      "Get in touch with Pathway to talk through your career direction, professional development goals, or organisational needs.",
    type: "website",
    url: "/contact",
  },
};

async function ContactMain() {
  let settings = {};

  try {
    settings = await getPublicSettings();
  } catch (error) {
    if (isPrerenderPostponeError(error)) {
      throw error;
    }

    settings = {};
  }

  const email = settings.contact_email;
  const phone = settings.contact_phone;

  return (
    <Container className="py-16 sm:py-20 lg:py-24">
      <div className="grid gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <SectionHeading
              eyebrow="Getting in touch"
              title="How can we help?"
              description="Whether you are considering a significant career change, planning your professional development, or looking for support for your organisation or team — a short message is a thoughtful place to begin."
            />

            {email || phone ? (
              <div className="mt-10">
                <h3 className="font-serif text-xl text-navy">Contact details</h3>
                <ul className="mt-4 divide-y divide-stone border-y border-stone">
                  {email ? (
                    <li className="py-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        Email
                      </p>
                      <p className="mt-1 break-words">
                        <a
                          href={`mailto:${email}`}
                          className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
                        >
                          {email}
                        </a>
                      </p>
                    </li>
                  ) : null}
                  {phone ? (
                    <li className="py-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
                        Phone
                      </p>
                      <p className="mt-1">
                        <a
                          href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                          className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
                        >
                          {phone}
                        </a>
                      </p>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}

            <p className="mt-10 leading-relaxed text-muted">
              In your message, it helps to share where you are now, what feels
              uncertain or important, and the kind of support you are looking
              for — there is no need to have everything figured out first.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 lg:col-start-6">
          <h2
            id="contact-form-heading"
            className="font-serif text-3xl leading-tight text-navy"
          >
            Send an inquiry
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed text-muted">
            Tell us a little about your situation. Fields marked{" "}
            <span aria-hidden="true" className="text-copper">
              *
            </span>{" "}
            are required.
          </p>
          <div className="mt-10">
            <ContactForm />
          </div>
        </div>
      </div>
    </Container>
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
        <Container className="relative py-14 sm:py-16 lg:py-20">
          <Breadcrumbs
            tone="light"
            items={[
              { label: "Home", href: "/" },
              { label: "Contact" },
            ]}
          />
          <p className="mt-10 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            Let&rsquo;s start a conversation
          </p>
          <h1
            id="contact-heading"
            className="mt-6 max-w-3xl font-serif text-5xl leading-[1.05] sm:text-6xl"
          >
            Every next chapter begins with a{" "}
            <span className="text-copper">conversation.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/75">
            Whether you are weighing a career transition, developing
            professionally, or considering support for your organisation —
            we would be glad to hear from you.
          </p>
        </Container>
      </section>

      <section aria-labelledby="contact-form-heading">
        <Suspense
          fallback={
            <Container className="py-20">
              <LoadingState message="Loading contact details…" />
            </Container>
          }
        >
          <ContactMain />
        </Suspense>
      </section>

      <section aria-labelledby="contact-explore-heading" className="bg-parchment">
        <Container className="py-14 sm:py-16">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="contact-explore-heading"
                className="font-serif text-3xl leading-tight text-navy"
              >
                Prefer to explore first?
              </h2>
              <p className="mt-3 max-w-xl leading-relaxed text-muted">
                Read more about how we work, the services we offer, and
                perspectives from the Pathway Journal.
              </p>
            </div>
            <p className="flex flex-wrap gap-x-8 gap-y-3">
              <Link
                href="/services"
                className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
              >
                Explore our services
              </Link>
              <Link
                href="/insights"
                className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
              >
                Read our insights
              </Link>
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
