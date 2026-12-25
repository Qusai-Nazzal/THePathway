import Link from "next/link";
import Container from "@/components/layout/Container";

export const metadata = {
  title: { absolute: "Page not found | Pathway Dashboard" },
  robots: { index: false, follow: false },
};

export default function DashboardNotFound() {
  return (
    <Container className="py-20 sm:py-24">
      <div className="mx-auto max-w-xl text-center">
        <p
          aria-hidden="true"
          className="font-serif text-7xl leading-none text-copper sm:text-8xl"
        >
          404
        </p>
        <h1 className="mt-6 font-serif text-4xl leading-tight text-navy">
          This dashboard page could not be found.
        </h1>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted">
          The address may be mistyped, or the area may not have been built
          yet. Return to the dashboard overview to continue.
        </p>
        <div className="mt-10">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
          >
            Back to dashboard overview
          </Link>
        </div>
      </div>
    </Container>
  );
}
