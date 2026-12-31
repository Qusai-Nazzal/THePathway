// Shared Services helpers (client-safe: no secrets, no server imports).

export function publicServiceHref(service) {
  if (!service || !service.is_visible || !service.slug) {
    return null;
  }

  return `/services/${service.slug}`;
}
