// Shared Pages CMS helpers (client-safe: no secrets, no server imports).

export const PAGE_STATUSES = ["draft", "published", "archived"];

export const STATUS_LABELS = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

/**
 * Slugs that are actually wired to a public website route rendering CMS page
 * content. Only "about" fetches its body from the Pages API; other published
 * pages have no public URL yet, so we never link to a dead or wrong route.
 */
export const PUBLIC_PAGE_SLUGS = new Set(["about"]);

export function publicPageHref(page) {
  if (!page || page.status !== "published") {
    return null;
  }

  return PUBLIC_PAGE_SLUGS.has(page.slug) ? `/${page.slug}` : null;
}

/**
 * Generate a URL slug from a title. Mirrors the backend `alpha_dash` rule.
 */
export function slugifyTitle(title) {
  const slug = String(title ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug.slice(0, 255).replace(/-+$/g, "");
}

/**
 * Whether the given abilities (from Laravel /auth/me) permit an admin-only
 * action. UI hint only — Laravel remains the authorization authority and any
 * forbidden call is handled from its 403 response.
 */
export function canPublish(abilities) {
  return Array.isArray(abilities) && abilities.includes("content.publish");
}

export function canArchive(abilities) {
  return Array.isArray(abilities) && abilities.includes("content.archive");
}
