"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatFileSize, mimeTypeLabel } from "@/lib/admin/media";

/**
 * Reusable featured-image picker used by the Page, Post and Service editors.
 * Browses the media library through the server-side proxy (the Sanctum token
 * never reaches the browser). Confirming returns the chosen media item (or
 * null when clearing); cancelling changes nothing.
 */
export default function MediaPickerDialog({
  open,
  title = "Choose featured image",
  currentId = null,
  onClose,
  onConfirm,
}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(currentId);
  const [selectedItem, setSelectedItem] = useState(null);
  const searchRef = useRef(null);
  const dialogRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const requestIdRef = useRef(0);

  // Reset local state when the picker opens (render-phase adjustment).
  const [wasOpen, setWasOpen] = useState(false);
  if (open && !wasOpen) {
    setWasOpen(true);
    setSelectedId(currentId);
    setSelectedItem(null);
    setSearchInput("");
    setDebouncedSearch("");
    setPage(1);
    setError("");
    setLoading(true);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    previouslyFocusedRef.current = document.activeElement;
    const timer = setTimeout(() => searchRef.current?.focus(), 0);

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocusedRef.current?.focus?.();
    };
  }, [open, onClose]);

  // Debounce the search box.
  useEffect(() => {
    if (!open) {
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
      setLoading(true);
      setError("");
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, open]);

  // Fetch library page. Loading/error clearing happens in async callbacks
  // (and in the handlers/timeout above), never synchronously in this effect.
  useEffect(() => {
    if (!open) {
      return;
    }

    const requestId = ++requestIdRef.current;

    const query = new URLSearchParams({ page: String(page), per_page: "24" });
    if (debouncedSearch) {
      query.set("search", debouncedSearch);
    }

    fetch(`/api/admin/media?${query.toString()}`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (requestId !== requestIdRef.current) {
          return;
        }

        if (!response.ok || payload?.success === false) {
          setItems([]);
          setMeta(null);
          setError(
            response.status === 401
              ? "Your session has expired. Please sign in again."
              : "The media library could not be loaded. Please try again.",
          );
          return;
        }

        setItems(Array.isArray(payload.data) ? payload.data : []);
        setMeta(payload.meta ?? null);
        setSelectedItem((previous) => {
          if (!previous) {
            return previous;
          }
          return payload.data?.find((item) => item.id === previous.id) ?? previous;
        });
      })
      .catch(() => {
        if (requestId === requestIdRef.current) {
          setError("The media library could not be loaded. Please try again.");
          setItems([]);
        }
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      });
  }, [open, page, debouncedSearch]);

  if (!open) {
    return null;
  }

  const currentPage = meta?.current_page ?? page;
  const lastPage = meta?.last_page ?? 1;
  const total = meta?.total ?? items.length;

  function choose(item) {
    setSelectedId(item.id);
    setSelectedItem(item);
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-navy/60"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-picker-title"
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-[2px] border border-stone bg-white shadow-soft sm:rounded-[2px]"
      >
        <div className="border-b border-stone px-5 py-4 sm:px-6">
          <h2 id="media-picker-title" className="font-serif text-2xl text-navy">
            {title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Choose an image from the media library. JPEG, PNG, WebP and GIF up to 10 MB.
          </p>
          <div className="mt-4">
            <label htmlFor="media-picker-search" className="block text-sm font-medium text-navy">
              Search media
            </label>
            <input
              ref={searchRef}
              id="media-picker-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by filename…"
              className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
            />
          </div>
        </div>

        <div className="min-h-48 flex-1 overflow-y-auto px-5 py-4 sm:px-6" aria-busy={loading}>
          {error ? (
            <div role="alert" className="rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
              <p className="font-medium text-navy">Media unavailable</p>
              <p className="mt-1 leading-relaxed text-muted">{error}</p>
            </div>
          ) : loading && items.length === 0 ? (
            <p role="status" className="py-10 text-center text-muted">
              Loading media…
            </p>
          ) : items.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-serif text-xl text-navy">
                {debouncedSearch ? "No matching media" : "The library is empty"}
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                {debouncedSearch
                  ? `No images match “${debouncedSearch}”. Try a different search.`
                  : "Upload images from the Media Library first, then return here to choose one."}
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted" role="status">
                {total} {total === 1 ? "image" : "images"}
                {loading ? " · updating…" : ""}
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((item) => {
                  const selected = selectedId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => choose(item)}
                        aria-pressed={selected}
                        aria-label={`${selected ? "Selected: " : "Select "}${item.original_name || "image"}`}
                        className={cn(
                          "group w-full overflow-hidden rounded-[2px] border text-left transition-colors",
                          selected
                            ? "border-copper ring-2 ring-copper/60"
                            : "border-stone hover:border-copper/60",
                        )}
                      >
                        <span className="relative block aspect-[4/3] overflow-hidden bg-stone/30">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.url}
                            alt={item.alt_text || item.original_name || ""}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                          {selected ? (
                            <span className="absolute right-2 top-2 rounded-full bg-copper px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ivory">
                              Selected
                            </span>
                          ) : null}
                        </span>
                        <span className="block px-3 py-2">
                          <span className="block truncate text-sm font-medium text-navy">
                            {item.original_name || "Untitled image"}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {mimeTypeLabel(item.mime_type)} · {formatFileSize(item.size)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {lastPage > 1 ? (
            <div className="mt-5 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentPage <= 1 || loading}
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setPage((value) => Math.max(1, value - 1));
                }}
                className="rounded-[2px] border border-navy/30 px-4 py-2 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <p className="text-sm text-muted" aria-current="page">
                Page {currentPage} of {lastPage}
              </p>
              <button
                type="button"
                disabled={currentPage >= lastPage || loading}
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setPage((value) => value + 1);
                }}
                className="rounded-[2px] border border-navy/30 px-4 py-2 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-stone px-5 py-4 sm:px-6">
          {currentId ? (
            <button
              type="button"
              onClick={() => onConfirm(null)}
              className="rounded-[2px] border border-error/60 px-4 py-2.5 font-medium text-error transition-colors hover:bg-error hover:text-ivory"
            >
              Remove image
            </button>
          ) : null}
          <div className="ml-auto flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[2px] border border-navy/30 px-5 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedItem}
              onClick={() => selectedItem && onConfirm(selectedItem)}
              className="rounded-[2px] bg-navy px-5 py-2.5 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use selected image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
