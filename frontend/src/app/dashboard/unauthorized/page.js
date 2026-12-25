import Link from "next/link";
import Container from "@/components/layout/Container";

export default function DashboardUnauthorizedPage() {
  return (
    <Container className="py-20 sm:py-24">
      <div className="mx-auto max-w-xl text-center">
        <p className="flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted">
          <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
          Restricted area
          <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
        </p>
        <h1 className="mt-6 font-serif text-4xl leading-tight text-navy sm:text-5xl">
          Access restricted
        </h1>
        <p className="mx-auto mt-5 max-w-md leading-relaxed text-muted">
          Your current role does not include access to this part of the
          dashboard. If you believe this is a mistake, contact an
          administrator.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
          >
            Back to dashboard overview
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-[2px] border border-navy/30 px-6 py-3 font-medium tracking-wide text-navy transition-colors hover:border-copper hover:bg-copper/10"
          >
            View public website
          </Link>
        </div>
      </div>
    </Container>
  );
}
