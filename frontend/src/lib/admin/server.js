import { revalidatePath } from "next/cache";
import { getAuthToken, isSameOriginRequest, laravelRequest } from "@/lib/auth/server";

// Server-only module: proxies Pages CMS calls to Laravel using the HttpOnly
// auth cookie. The Sanctum token never reaches browser JavaScript.

const PUBLIC_REVALIDATE_PATHS = ["/about", "/dashboard/pages"];

function revalidatePublicPages() {
  for (const path of PUBLIC_REVALIDATE_PATHS) {
    try {
      revalidatePath(path);
    } catch {
      // Revalidation is best-effort; the API write already succeeded.
    }
  }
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
