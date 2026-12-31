// Shared Posts/Categories helpers (client-safe: no secrets, no server imports).

export function publicPostHref(post) {
  if (!post || post.status !== "published" || !post.slug) {
    return null;
  }

  return `/insights/${post.slug}`;
}
