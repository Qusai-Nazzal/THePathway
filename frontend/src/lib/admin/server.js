import { revalidatePath } from "next/cache";
import { getAuthToken, isSameOriginRequest, laravelRequest } from "@/lib/auth/server";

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

export function isPositiveIntegerId(value) {
  return /^\d+$/.test(String(value));
}
