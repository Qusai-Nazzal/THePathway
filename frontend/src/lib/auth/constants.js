export const AUTH_COOKIE_NAME = "pathway_admin_token";

export const ROLE_LABELS = {
  admin: "Administrator",
  editor: "Editor",
};

/**
 * Validate a post-login destination. Only internal dashboard paths are
 * trusted; anything else (external URLs, protocol-relative URLs, other
 * application paths) falls back to the dashboard overview.
 */
export function safeNextPath(value) {
  if (typeof value !== "string") {
    return "/dashboard";
  }

  const trimmed = value.trim();

  if (
    !trimmed.startsWith("/dashboard") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    trimmed.includes("://") ||
    /[\s\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return "/dashboard";
  }

  return trimmed;
}
