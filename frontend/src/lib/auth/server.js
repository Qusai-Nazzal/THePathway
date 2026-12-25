import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, safeNextPath } from "./constants";

// Server-only module: never import from Client Components. The Sanctum
// bearer token lives exclusively in an HttpOnly cookie and is only ever
// read here, on the server.

const DEFAULT_TIMEOUT_MS = 10000;
const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function getServerApiBaseUrl() {
  const configured =
    process.env.API_URL?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();

  const raw = configured || "http://localhost:8000/api/v1";

  try {
    return new URL(raw).toString().replace(/\/$/, "");
  } catch {
    return "http://localhost:8000/api/v1";
  }
}

/**
 * Low-level Laravel request from the server. Returns { status, payload }
 * and never throws for HTTP responses; network failures return status 0.
 * Payloads and credentials are never logged.
 */
export async function laravelRequest(path, { method = "GET", body, token } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const requestHeaders = { Accept: "application/json" };

    if (body !== undefined) {
      requestHeaders["Content-Type"] = "application/json";
    }

    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${getServerApiBaseUrl()}${path}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    });

    let payload = null;

    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    return { status: response.status, payload };
  } catch {
    return { status: 0, payload: null };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAuthToken() {
  const store = await cookies();
  return store.get(AUTH_COOKIE_NAME)?.value || null;
}

function publicUser(user) {
  if (!user || typeof user !== "object") {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

/**
 * Validate the session against Laravel (GET /auth/me). Memoised per request
 * so layouts and pages share one call.
 * Returns: { status: "ok", user, abilities } | { status: "invalid" } |
 *          { status: "unavailable" }
 */
export const getSessionUser = cache(async () => {
  const token = await getAuthToken();

  if (!token) {
    return { status: "invalid" };
  }

  const { status, payload } = await laravelRequest("/auth/me", { token });

  if (status === 200 && payload?.success && payload.data?.user) {
    const user = publicUser(payload.data.user);

    if (!user) {
      return { status: "invalid" };
    }

    return {
      status: "ok",
      user,
      abilities: Array.isArray(payload.data.abilities)
        ? payload.data.abilities
        : [],
    };
  }

  if (status === 401 || status === 403) {
    return { status: "invalid" };
  }

  return { status: "unavailable" };
});

/**
 * For dashboard layouts/pages: returns the session, redirects to /login
 * (preserving a validated intended destination) when unauthenticated, and
 * returns { status: "unavailable" } when Laravel cannot be reached.
 */
export async function requireSession(intendedPath = "/dashboard") {
  const session = await getSessionUser();

  if (session.status === "ok") {
    return session;
  }

  if (session.status === "unavailable") {
    return session;
  }

  redirect(`/login?next=${encodeURIComponent(safeNextPath(intendedPath))}`);
}

/**
 * For future admin-only dashboard routes: Editor sessions are redirected to
 * the unauthorized page. Returns the session or the unavailable sentinel.
 */
export async function requireRole(role, intendedPath = "/dashboard") {
  const session = await requireSession(intendedPath);

  if (session.status !== "ok") {
    return session;
  }

  if (session.user.role !== role) {
    redirect("/dashboard/unauthorized");
  }

  return session;
}

/**
 * Authenticated Laravel request using the HttpOnly cookie token.
 * This is the reusable boundary for future dashboard features.
 */
export async function authedApiRequest(path, options = {}) {
  const token = await getAuthToken();
  return laravelRequest(path, { ...options, token });
}

/**
 * Fetch the dashboard overview summary from Laravel using the HttpOnly
 * cookie token. The token never reaches the browser.
 *
 * Returns: { status: "ok", data } | { status: "unavailable" } |
 *          { status: "invalid" }
 */
export async function getDashboardOverview() {
  const token = await getAuthToken();

  if (!token) {
    return { status: "invalid" };
  }

  const { status, payload } = await laravelRequest("/dashboard/overview", {
    token,
  });

  if (status === 200 && payload?.success && payload.data) {
    return { status: "ok", data: payload.data };
  }

  if (status === 401 || status === 403) {
    return { status: "invalid" };
  }

  return { status: "unavailable" };
}

export async function setAuthCookie(token) {
  const store = await cookies();

  store.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: AUTH_COOKIE_MAX_AGE_SECONDS,
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.delete(AUTH_COOKIE_NAME);
}

/**
 * Same-origin guard for state-changing route handlers: when an Origin
 * header is present (all browsers send it on POST), its host must match
 * the request Host.
 */
export function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");

  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function getIntendedPath(fallback = "/dashboard") {
  const pathname = (await headers()).get("x-pathname");
  return pathname ? safeNextPath(pathname) : safeNextPath(fallback);
}
