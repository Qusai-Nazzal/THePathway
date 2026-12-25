import { apiGet, apiPost, apiRequest } from "./client";

function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export async function getServices(options = {}) {
  const data = await apiGet("/services", options);
  return Array.isArray(data) ? data : [];
}

export async function getService(slug, options = {}) {
  return apiGet(`/services/${encodeURIComponent(slug)}`, options);
}

export async function getPosts(params = {}, options = {}) {
  const envelope = await apiRequest(`/posts${buildQueryString(params)}`, options);

  return {
    posts: Array.isArray(envelope.data) ? envelope.data : [],
    meta: envelope.meta ?? null,
  };
}

export async function getPost(slug, options = {}) {
  return apiGet(`/posts/${encodeURIComponent(slug)}`, options);
}

export async function getPage(slug, options = {}) {
  return apiGet(`/pages/${encodeURIComponent(slug)}`, options);
}

export async function getPublicSettings(options = {}) {
  const data = await apiGet("/settings/public", options);
  return data && typeof data === "object" && !Array.isArray(data) ? data : {};
}

export async function submitInquiry(payload, options = {}) {
  return apiPost("/contact", payload, options);
}

export async function getNavigation(location, options = {}) {
  const query = location ? buildQueryString({ location }) : "";
  const data = await apiGet(`/navigation${query}`, options);
  return Array.isArray(data) ? data : [];
}
