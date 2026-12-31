import Link from "next/link";
import Container from "@/components/layout/Container";
import AiAssistantWorkspace from "@/components/admin/AiAssistantWorkspace";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { authedApiRequest, requireRole } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "AI Content Assistant | Pathway Dashboard" },
  description: "Generate and refine Pathway article drafts with AI assistance.",
  robots: { index: false, follow: false },
};

export default async function DashboardAiAssistantPage() {
  const session = await requireRole("admin", "/dashboard/ai-assistant");

  if (session.status !== "ok") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            AI assistant unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not verify your sign-in because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard/ai-assistant"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { status, payload } = await authedApiRequest("/admin/ai/status");
  const configured = status === 200 && payload?.success && payload.data?.configured === true;

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-3xl">
        <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">
          AI Content Assistant
        </h1>
        <p className="mt-3 leading-relaxed text-muted">
          Draft, rewrite and polish Pathway articles with editorial AI help. Everything
          generated here is a suggestion for your review — it is never published or saved
          automatically, and approved results continue into the post editor as unpublished drafts.
        </p>
      </div>

      <div className="mt-10">
        <AiAssistantWorkspace configured={configured} />
      </div>
    </Container>
  );
}
