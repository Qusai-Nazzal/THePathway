import Button from "./Button";
import Container from "@/components/layout/Container";

export default function ClosingCta({
  eyebrow = "Begin the conversation",
  title,
  description,
  primary,
  secondary,
}) {
  return (
    <section aria-labelledby="closing-cta-heading" className="relative overflow-hidden bg-navy text-ivory">
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 48 48"
        fill="none"
        className="pointer-events-none absolute -left-16 top-1/2 h-80 w-80 -translate-y-1/2 text-copper opacity-15"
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
      <Container className="relative py-20 sm:py-24 lg:py-28">
        <div className="grid items-end gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
              <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
              {eyebrow}
            </p>
            <h2
              id="closing-cta-heading"
              className="mt-6 font-serif text-4xl leading-[1.08] sm:text-5xl"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory/75">
                {description}
              </p>
            ) : null}
            <div className="mt-10 flex flex-wrap gap-4">
              {primary ? (
                <Button href={primary.href} variant="ivory" size="lg">
                  {primary.label}
                </Button>
              ) : null}
              {secondary ? (
                <Button href={secondary.href} variant="outlineLight" size="lg">
                  {secondary.label}
                </Button>
              ) : null}
            </div>
          </div>
          <div className="hidden lg:col-span-3 lg:col-start-10 lg:block" aria-hidden="true">
            <svg
              viewBox="0 0 48 48"
              fill="none"
              focusable="false"
              className="h-44 w-44 text-copper"
            >
              <path
                d="M7 40 H18 L26 28 L31 32 L41 14"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
              <path
                d="M32 13 H41 V22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
            </svg>
          </div>
        </div>
      </Container>
    </section>
  );
}
