import Link from "next/link";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Container from "@/components/layout/Container";

export function LegalPlaceholder({ children }) {
  return (
    <span className="inline rounded-[2px] border border-warning/50 bg-warning/10 px-1.5 py-0.5 text-sm font-medium leading-relaxed text-navy">
      {children}
    </span>
  );
}

export default function LegalPage({
  eyebrow,
  title,
  intro,
  updated,
  crumbLabel,
  sections,
}) {
  return (
    <>
      <section
        aria-labelledby="legal-heading"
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
              { label: crumbLabel },
            ]}
          />
          <p className="mt-10 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            {eyebrow}
          </p>
          <h1
            id="legal-heading"
            className="mt-6 max-w-3xl font-serif text-5xl leading-[1.05] sm:text-6xl"
          >
            {title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ivory/75">
            {intro}
          </p>
          <p className="mt-8 text-sm leading-relaxed text-ivory/60">{updated}</p>
        </Container>
      </section>

      <Container className="py-14 sm:py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
          <aside className="lg:col-span-3">
            <nav aria-label="On this page" className="lg:sticky lg:top-32">
              <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
                On this page
              </h2>
              <ol className="mt-5 grid grid-cols-1 gap-y-3 min-[480px]:grid-cols-2 lg:grid-cols-1">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <Link
                      href={`#${section.id}`}
                      className="group flex items-baseline gap-2.5 leading-snug text-navy/75 transition-colors hover:text-navy"
                    >
                      <span
                        aria-hidden="true"
                        className="font-serif text-base text-copper"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="underline-offset-4 group-hover:underline group-hover:decoration-copper">
                        {section.heading}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <article aria-label={title} className="lg:col-span-8 lg:col-start-5">
            <div className="prose-pathway max-w-3xl">
              {sections.map((section, index) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`${section.id}-heading`}
                  className="scroll-mt-32"
                >
                  <h2
                    id={`${section.id}-heading`}
                    className={index === 0 ? "mt-0!" : undefined}
                  >
                    {index + 1}. {section.heading}
                  </h2>
                  {section.content}
                </section>
              ))}
            </div>

            <div className="mt-16 flex flex-wrap gap-x-8 gap-y-3 border-t border-stone pt-8">
              <Link
                href="/"
                className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
              >
                Back to the homepage
              </Link>
              <Link
                href="/contact"
                className="font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 transition-colors hover:decoration-navy"
              >
                Contact us
              </Link>
            </div>
          </article>
        </div>
      </Container>
    </>
  );
}
