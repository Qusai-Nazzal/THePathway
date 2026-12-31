import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Container from "@/components/layout/Container";
import UsersManager from "@/components/admin/UsersManager";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { authedApiRequest, getSessionUser, requireRole } from "@/lib/auth/server";

export const metadata = {
  title: { absolute: "Users | Pathway Dashboard" },
  description: "Manage Pathway dashboard users.",
  robots: { index: false, follow: false },
};

const VALID_ROLES = new Set(["admin", "editor"]);

export default async function DashboardUsersPage({ searchParams }) {
  const session = await requireRole("admin", "/dashboard/users");
  const currentUser = await getSessionUser();

  if (session.status !== "ok") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Users unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not verify your sign-in because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard/users"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const params = await searchParams;
  const query = typeof params?.q === "string" ? params.q : "";
  const role = typeof params?.role === "string" && VALID_ROLES.has(params.role) ? params.role : "";
  const pageParam = Number.parseInt(params?.page ?? "1", 10);
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const apiQuery = new URLSearchParams();
  if (query) apiQuery.set("search", query);
  if (role) apiQuery.set("role", role);
  apiQuery.set("page", String(page));
  apiQuery.set("per_page", "15");

  const { status: apiStatus, payload } = await authedApiRequest(`/users?${apiQuery.toString()}`);

  if (apiStatus === 401) {
    redirect(`/login?next=${encodeURIComponent("/dashboard/users")}`);
  }

  if (apiStatus === 403) {
    redirect("/dashboard/unauthorized");
  }

  if (apiStatus === 404) {
    notFound();
  }

  const unavailable = apiStatus !== 200 || !payload?.success;

  if (unavailable) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-md text-center">
          <div className="flex justify-center">
            <PathwayLogo href="/dashboard" />
          </div>
          <h1 className="mt-10 font-serif text-3xl leading-tight text-navy">
            Users unavailable
          </h1>
          <p className="mt-4 leading-relaxed text-muted" role="alert">
            We could not load the users because the Pathway service is
            unavailable right now. Please try again in a moment.
          </p>
          <div className="mt-8">
            <Link
              href="/dashboard/users"
              className="inline-flex items-center justify-center rounded-[2px] bg-navy px-6 py-3 font-medium tracking-wide text-ivory transition-colors hover:bg-navy-light"
            >
              Try again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const users = Array.isArray(payload.data) ? payload.data : [];
  const meta = payload.meta ?? { total: users.length, current_page: page, last_page: 1 };
  const currentUserId = currentUser.status === "ok" ? currentUser.user.id : null;

  return (
    <Container className="py-10 sm:py-12 lg:py-16">
      <div>
        <h1 className="font-serif text-4xl leading-tight text-navy sm:text-5xl">Users</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          Team accounts for the Pathway dashboard. Only administrators can create,
          edit or delete users.
        </p>
      </div>

      <div className="mt-10">
        <UsersManager
          users={users}
          meta={meta}
          query={query}
          role={role}
          currentUserId={currentUserId}
        />
      </div>
    </Container>
  );
}
