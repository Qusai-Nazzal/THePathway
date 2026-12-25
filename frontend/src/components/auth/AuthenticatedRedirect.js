"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Client-side guard that redirects already-authenticated users away from the
 * sign-in page.
 *
 * Rendered on every login page load. On mount it verifies the session against
 * `/api/auth/me` (the HttpOnly cookie is sent automatically). If the session
 * is valid, the user is redirected to the intended dashboard destination.
 * Fails closed: any error or unverified session leaves the user on the login
 * form.
 */
export default function AuthenticatedRedirect({ nextPath = "/dashboard" }) {
  const router = useRouter();

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (mounted && response.ok) {
          router.push(nextPath);
        }
      } catch {
        // Fail closed — remain on the sign-in page.
      }
    })();

    return () => {
      mounted = false;
    };
  }, [nextPath, router]);

  return null;
}
