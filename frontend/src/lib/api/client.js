const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v1";
const DEFAULT_TIMEOUT_MS = 10000;

export function getApiBaseUrl() {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!configured) {
    return DEFAULT_API_BASE_URL;
  }

  try {
    return new URL(configured).toString().replace(/\/$/, "");
  } catch {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `Invalid NEXT_PUBLIC_API_URL "${configured}"; falling back to ${DEFAULT_API_BASE_URL}.`,
      );
    }
    return DEFAULT_API_BASE_URL;
  }
}

export const API_BASE_URL = getApiBaseUrl();

export function isPrerenderPostponeError(error) {
  const message = error?.message;

  return (
    typeof message === "string" &&
    message.includes("During prerendering, fetch() rejects when the prerender is complete")
  );
}

export class ApiError extends Error {
  constructor(message, { status = 0, errors = {}, payload = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.payload = payload;
  }
}

function assertSuccessEnvelope(payload, status) {
  if (!payload || typeof payload !== "object" || typeof payload.success !== "boolean") {
    throw new ApiError(`Unexpected response from the API (status ${status}).`, {
      status,
      payload,
    });
  }

  if (!payload.success) {
    throw new ApiError(payload.message || "Request failed.", {
      status,
      errors: payload.errors ?? {},
      payload,
    });
  }

  return payload;
}

export async function apiRequest(path, options = {}) {
  if (typeof path !== "string" || !path.startsWith("/")) {
    throw new TypeError("API path must be a string starting with '/'.");
  }

  const {
    method = "GET",
    body,
    token,
    headers: extraHeaders,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    ...fetchOptions
  } = options;

  const headers = new Headers(extraHeaders ?? {});
  headers.set("Accept", "application/json");

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: signal ?? controller.signal,
    });
  } catch (error) {
    // Next.js PPR rejects in-flight fetches when the static prerender pass
    // completes; that signal must propagate so React can postpone and retry
    // in the dynamic pass instead of treating it as a network failure.
    if (isPrerenderPostponeError(error)) {
      throw error;
    }

    if (timedOut) {
      throw new ApiError("The request timed out. Please try again.", { status: 0 });
    }
    throw new ApiError("Network request failed. Please try again.", { status: 0 });
  } finally {
    clearTimeout(timeout);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return assertSuccessEnvelope(payload, response.status);
}

export async function apiGet(path, options = {}) {
  const envelope = await apiRequest(path, { ...options, method: "GET" });
  return envelope.data;
}

export async function apiPost(path, body, options = {}) {
  const envelope = await apiRequest(path, { ...options, method: "POST", body });
  return envelope.data;
}
