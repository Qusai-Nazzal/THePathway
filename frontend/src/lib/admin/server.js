import { revalidatePath } from "next/cache";
import { getAuthToken, getServerApiBaseUrl, isSameOriginRequest, laravelRequest } from "@/lib/auth/server";

// Server-only module: proxies Pages CMS calls to Laravel using the HttpOnly
// auth cookie. The Sanctum token never reaches browser JavaScript.

const PUBLIC_REVALIDATE_PATHS = ["/about", "/dashboard/pages"];

function revalidatePaths(paths) {
  for (const entry of paths) {
    try {
      if (Array.isArray(entry)) {
        revalidatePath(entry[0], entry[1]);
      } else {
        revalidatePath(entry);
      }
    } catch {
      // Revalidation is best-effort; the API write already succeeded.
    }
  }
}

function revalidatePublicPages() {
  revalidatePaths(PUBLIC_REVALIDATE_PATHS);
}

/**
 * Forward a Pages API request to Laravel and shape the browser response.
 * Preserves the Laravel envelope ({ success, data, meta, message }) and the
 * 422 validation `errors` map so the client can render field errors.
 */
export async function proxyPageRequest(request, { method, path, body, revalidate = false }) {
  const { status, payload } = await laravelRequest(path, {
    method,
    body,
    token: await getAuthToken(),
  });

  if (status === 0) {
    return Response.json(
      { success: false, message: "The Pathway service is unavailable. Please try again shortly.", errors: {} },
      { status: 502 },
    );
  }

  const succeeded = status >= 200 && status < 300 && payload?.success !== false;

  if (succeeded && revalidate) {
    revalidatePublicPages();
  }

  return Response.json(
    payload ?? { success: false, message: "Unexpected response from the Pathway service.", errors: {} },
    { status },
  );
}

export function isSameOrigin(request) {
  return isSameOriginRequest(request);
}

/**
 * Generic CMS proxy used by Posts and Categories. `revalidate` is a list of
 * public/dashboard paths to revalidate after a successful write.
 */
export async function proxyCmsRequest(request, { method, path, body, revalidate = [] }) {
  const { status, payload } = await laravelRequest(path, {
    method,
    body,
    token: await getAuthToken(),
  });

  if (status === 0) {
    return Response.json(
      { success: false, message: "The Pathway service is unavailable. Please try again shortly.", errors: {} },
      { status: 502 },
    );
  }

  const succeeded = status >= 200 && status < 300 && payload?.success !== false;

  if (succeeded && revalidate.length > 0) {
    revalidatePaths(revalidate);
  }

  return Response.json(
    payload ?? { success: false, message: "Unexpected response from the Pathway service.", errors: {} },
    { status },
  );
}

export const INSIGHTS_REVALIDATE_PATHS = ["/insights", ["/insights/[slug]", "page"]];

export const SERVICES_REVALIDATE_PATHS = ["/services", ["/services/[slug]", "page"]];

// Public chrome (header/footer/settings) renders on every public page, so
// settings/navigation changes revalidate the public route set.
export const PUBLIC_SITE_REVALIDATE_PATHS = [
  "/",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/services",
  "/insights",
  ["/insights/[slug]", "page"],
  ["/services/[slug]", "page"],
];

/**
 * Load all categories for selectors (editor assignment + listing filter).
 * Server-only: uses the HttpOnly cookie via authedApiRequest semantics here
 * through laravelRequest. Returns [] on any failure; callers distinguish
 * "no categories" (empty list with ok status) via `status`.
 */
export async function fetchAllCategories() {
  const categories = [];
  let page = 1;

  // Categories are a small editorial taxonomy; cap defensively at 10 pages
  // of 50 (500 categories) to avoid unbounded loops.
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { status, payload } = await laravelRequest(
      `/admin/categories?page=${page}&per_page=50`,
      { token: await getAuthToken() },
    );

    if (status !== 200 || !payload?.success || !Array.isArray(payload.data)) {
      return { status, categories };
    }

    categories.push(...payload.data);

    const lastPage = payload.meta?.last_page ?? page;
    if (page >= lastPage) {
      break;
    }
    page += 1;
  }

  return { status: 200, categories };
}

export function originForbidden() {
  return Response.json(
    { success: false, message: "This action could not be completed from another site.", errors: {} },
    { status: 403 },
  );
}

export function parseJsonBody(request) {
  return request.json().catch(() => null);
}

/**
 * Forward a multipart form (media upload) to Laravel. The browser can never
 * set the Authorization header, so the HttpOnly cookie token is attached
 * here, server-side. Content-Type (with boundary) is left to fetch.
 */
export async function proxyFormRequest(request, { path, formData }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(`${getServerApiBaseUrl()}${path}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${await getAuthToken()}`,
      },
      body: formData,
      signal: controller.signal,
      cache: "no-store",
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    return Response.json(
      payload ?? { success: false, message: "Unexpected response from the Pathway service.", errors: {} },
      { status: response.status },
    );
  } catch {
    return Response.json(
      { success: false, message: "The Pathway service is unavailable. Please try again shortly.", errors: {} },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}

export function isPositiveIntegerId(value) {
  return /^\d+$/.test(String(value));
}
