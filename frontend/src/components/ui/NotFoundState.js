import Button from "./Button";

export default function NotFoundState({
  title = "This page couldn’t be found.",
  message = "The page you are looking for does not exist, may have moved, or is no longer available. Try returning to the homepage, or explore our services to find what you need.",
}) {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="relative overflow-hidden"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 48 48"
        fill="none"
        className="pointer-events-none absolute -right-16 top-16 h-80 w-80 text-copper opacity-15"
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
      <div className="relative mx-auto w-full max-w-7xl px-5 py-24 text-center sm:px-8 sm:py-32">
        <p
          aria-hidden="true"
          className="font-serif text-8xl leading-none text-copper sm:text-9xl"
        >
          404
        </p>
        <p className="mt-8 flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
          <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
          Page not found
          <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
        </p>
        <h1
          id="not-found-heading"
          className="mx-auto mt-6 max-w-xl font-serif text-4xl leading-[1.12] text-navy sm:text-5xl"
        >
          {title}
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted sm:text-lg">
          {message}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Button href="/" size="lg">
            Return to the homepage
          </Button>
          <Button href="/services" variant="secondary" size="lg">
            Explore our services
          </Button>
        </div>
      </div>
    </section>
  );
}
