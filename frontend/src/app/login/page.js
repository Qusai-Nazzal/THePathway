import PathwayLogo from "@/components/brand/PathwayLogo";
import LoginForm from "@/components/auth/LoginForm";
import AuthenticatedRedirect from "@/components/auth/AuthenticatedRedirect";
import { safeNextPath } from "@/lib/auth/constants";
import { getSessionUser } from "@/lib/auth/server";

// This page reads `searchParams` (?next=) and the auth cookie (via
// getSessionUser), so it must render at request time rather than as part
// of the prerendered instant shell (Next.js Cache Components).
export const instant = false;

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const nextPath = safeNextPath(params?.next);

  const session = await getSessionUser();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Redirects already-authenticated users to the dashboard client-side. */}
      <AuthenticatedRedirect nextPath={nextPath} />
      <section
        aria-labelledby="login-heading"
        className="relative overflow-hidden bg-navy px-5 py-10 text-ivory sm:px-8 lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 48 48"
          fill="none"
          className="pointer-events-none absolute -bottom-24 -left-16 h-96 w-96 text-copper opacity-15"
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
        <div className="relative">
          <PathwayLogo variant="light" href="/" />
        </div>
        <div className="relative mt-12 max-w-md lg:mt-0">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-ivory/70">
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
            Pathway CMS
          </p>
          <h1
            id="login-heading"
            className="mt-6 font-serif text-4xl leading-[1.1] sm:text-5xl"
          >
            Welcome back to{" "}
            <span className="text-copper">Pathway.</span>
          </h1>
          <p className="mt-5 leading-relaxed text-ivory/75">
            Sign in to manage the consultancy&rsquo;s website content,
            media, and inquiries from one calm, considered workspace.
          </p>
        </div>
        <p className="relative mt-12 hidden text-sm text-ivory/50 lg:block">
          Authorised team members only.
        </p>
      </section>

      <section
        aria-labelledby="login-form-heading"
        className="flex items-center px-5 py-12 sm:px-8 lg:px-12"
      >
        <div className="mx-auto w-full max-w-md">
          <h2
            id="login-form-heading"
            className="font-serif text-3xl leading-tight text-navy"
          >
            Sign in
          </h2>
          <p className="mt-3 leading-relaxed text-muted">
            Use the email address and password provided by your
            administrator.
          </p>
          <div className="mt-10">
            <LoginForm
              nextPath={nextPath}
              unavailableNotice={session.status === "unavailable"}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
