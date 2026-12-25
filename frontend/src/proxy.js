import { NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, safeNextPath } from "@/lib/auth/constants";

// Optimistic gate only: without an auth cookie, dashboard URLs bounce to
// /login with a validated intended destination. Authoritative validation
// against Laravel always happens in the dashboard layout (lib/auth/server).
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  // Without an auth cookie, dashboard URLs bounce to /login with a
  // validated intended destination.
  if (
    (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) &&
    !request.cookies.has(AUTH_COOKIE_NAME)
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", safeNextPath(pathname));
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
