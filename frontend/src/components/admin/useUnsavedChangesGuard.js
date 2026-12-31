"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Unsaved-changes guard shared by CMS editors.
 *
 * - Warns on browser unload (tab close / reload / external navigation).
 * - Intercepts in-app anchor clicks while dirty and exposes `pendingHref`
 *   so the editor can render a confirmation dialog.
 * - `confirmLeave()` suspends the guard and returns the pending href.
 * - `requestLeave(href)` is for explicit Cancel controls: returns true when
 *   a confirmation is now pending (caller should preventDefault).
 */
export function useUnsavedChangesGuard(isDirty) {
  const [pendingHref, setPendingHref] = useState(null);
  const dirtyRef = useRef(isDirty);
  const suspendedRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = isDirty && !suspendedRef.current;
  }, [isDirty]);

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  useEffect(() => {
    function handleClick(event) {
      if (!dirtyRef.current) {
        return;
      }

      const anchor = event.target.closest?.("a[href]");
      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) {
        return;
      }

      const url = new URL(href, window.location.origin);
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }

      event.preventDefault();
      setPendingHref(href);
    }

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

  function requestLeave(href) {
    if (dirtyRef.current) {
      setPendingHref(href);
      return true;
    }
    return false;
  }

  function confirmLeave() {
    suspendedRef.current = true;
    dirtyRef.current = false;
    const href = pendingHref;
    setPendingHref(null);
    return href;
  }

  function cancelLeave() {
    setPendingHref(null);
  }

  return { pendingHref, requestLeave, confirmLeave, cancelLeave };
}
