"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { canArchive, canPublish, publicPageHref } from "@/lib/admin/pages";
import ConfirmDialog from "./ConfirmDialog";
import StatusBadge from "./StatusBadge";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export default function PagesManager({
  pages,
  meta,
  query,
  status,
  notice,
  abilities = [],
}) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(query);
  const [rowError, setRowError] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const debounceRef = useRef(null);

  const isAdminPublish = canPublish(abilities);
  const isAdminArchive = canArchive(abilities);

  const navigate = useCallback(
    (params) => {
      const searchParams = new URLSearchParams();
      if (params.search) searchParams.set("q", params.search);
      if (params.status) searchParams.set("status", params.status);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/pages?${suffix}` : "/dashboard/pages");
    },
    [router],
  );

  // Debounced search: preserves the query in the URL while typing stops.
  useEffect(() => {
    if (searchInput === query) {
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: searchInput.trim(), status, page: 1 });
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [searchInput, query, status, navigate]);

  function handleStatusChange(event) {
    navigate({ search: query, status: event.target.value, page: 1 });
  }

  function clearFilters() {
    setSearchInput("");
    navigate({ search: "", status: "", page: 1 });
  }

  async function runAction(action, page) {
    setBusyId(`${action}-${page.id}`);
    setRowError("");

    try {
      const response =
        action === "delete"
          ? await fetch(`/api/admin/pages/${page.id}`, { method: "DELETE" })
          : await fetch(`/api/admin/pages/${page.id}/${action}`, { method: "POST" });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setPendingAction(null);
        router.refresh();
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/pages")}`);
        return;
      }

      if (response.status === 403) {
        setRowError("You do not have permission to perform this action.");
      } else if (response.status === 404) {
        setRowError("That page could not be found. It may have been deleted.");
        router.refresh();
      } else {
        setRowError(payload?.message || "The action could not be completed. Please try again.");
      }
    } catch {
      setRowError("The Pathway service is unavailable. Please try again.");
    } finally {
      setBusyId(null);
      setPendingAction(null);
    }
  }

  const hasFilters = Boolean(query || status);
  const total = meta?.total ?? pages.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const confirmConfig = pendingAction
    ? {
        publish: {
          title: "Publish this page?",
          description: `"${pendingAction.page.title}" will become visible on the public website immediately.`,
          confirmLabel: "Publish page",
          destructive: false,
        },
        archive: {
          title: "Archive this page?",
          description: `"${pendingAction.page.title}" will be hidden from the public website. Its content is kept.`,
          confirmLabel: "Archive page",
          destructive: false,
        },
        delete: {
          title: "Delete this page?",
          description: `"${pendingAction.page.title}" will be permanently deleted. This cannot be undone.`,
          confirmLabel: "Delete page",
          destructive: true,
        },
      }[pendingAction.action]
    : null;

  return (
    <div>
      {notice ? (
        <div
          role="status"
          className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4"
        >
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      {rowError ? (
        <div role="alert" className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Action failed</p>
          <p className="mt-1 leading-relaxed text-muted">{rowError}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border border-stone bg-white/60 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="pages-search" className="block text-sm font-medium text-navy">
            Search by title
          </label>
          <input
            id="pages-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search pages…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        <div>
          <label htmlFor="pages-status" className="block text-sm font-medium text-navy">
            Status
          </label>
          <select
            id="pages-status"
            value={status}
            onChange={handleStatusChange}
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy focus:border-copper sm:w-48"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      <p className="mt-4 text-sm text-muted" role="status">
        {total === 0
          ? hasFilters
            ? "No pages match your search."
            : "No pages yet."
          : `${total} ${total === 1 ? "page" : "pages"}${hasFilters ? " matching your filters" : ""}`}
      </p>

      {pages.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          {hasFilters ? (
            <>
              <h2 className="font-serif text-2xl text-navy">No results found</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                No pages match “{query}”
                {status ? ` with status ${status}` : ""}. Try a different search or clear the filters.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <h2 className="font-serif text-2xl text-navy">No pages yet</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                Create your first page to start building the public website. New pages are saved as drafts.
              </p>
              <Link
                href="/dashboard/pages/create"
                className="mt-6 inline-flex rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
              >
                Create your first page
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-6 hidden overflow-hidden border border-stone bg-white/60 md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-stone bg-white/80 text-xs font-semibold uppercase tracking-wide text-muted">
                  <th scope="col" className="px-5 py-3">Title</th>
                  <th scope="col" className="px-5 py-3">Status</th>
                  <th scope="col" className="px-5 py-3">Published</th>
                  <th scope="col" className="px-5 py-3">Updated</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60">
                {pages.map((page) => {
                  const href = publicPageHref(page);
                  const busy = busyId?.endsWith(String(page.id));
                  return (
                    <tr key={page.id} className="transition-colors hover:bg-copper/5">
                      <td className="px-5 py-4">
                        <Link
                          href={`/dashboard/pages/${page.id}/edit`}
                          className="font-serif text-lg text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                        >
                          {page.title}
                        </Link>
                        <p className="mt-0.5 font-mono text-xs text-muted">/{page.slug}</p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={page.status} />
                      </td>
                      <td className="px-5 py-4 text-sm text-muted">
                        {page.published_at ? formatDate(page.published_at) : "—"}
                      </td>
                      <td className="px-5 py-4 text-sm text-muted">{formatDate(page.updated_at)}</td>
                      <td className="px-5 py-4">
                        <PageRowActions
                          page={page}
                          publicHref={href}
                          canPublishPage={isAdminPublish}
                          canArchivePage={isAdminArchive}
                          busy={busy}
                          onAction={(action) => setPendingAction({ action, page })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="mt-6 space-y-4 md:hidden">
            {pages.map((page) => {
              const href = publicPageHref(page);
              const busy = busyId?.endsWith(String(page.id));
              return (
                <li key={page.id} className="border border-stone bg-white/60 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/dashboard/pages/${page.id}/edit`}
                      className="font-serif text-lg leading-snug text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                    >
                      {page.title}
                    </Link>
                    <StatusBadge status={page.status} />
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">/{page.slug}</p>
                  <p className="mt-3 text-sm text-muted">
                    Updated {formatDate(page.updated_at)}
                    {page.published_at ? ` · Published ${formatDate(page.published_at)}` : ""}
                  </p>
                  <div className="mt-4">
                    <PageRowActions
                      page={page}
                      publicHref={href}
                      canPublishPage={isAdminPublish}
                      canArchivePage={isAdminArchive}
                      busy={busy}
                      onAction={(action) => setPendingAction({ action, page })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Pages pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => navigate({ search: query, status, page: currentPage - 1 })}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <p className="text-sm text-muted" aria-current="page">
            Page {currentPage} of {lastPage}
          </p>
          <button
            type="button"
            disabled={currentPage >= lastPage}
            onClick={() => navigate({ search: query, status, page: currentPage + 1 })}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      ) : null}

      {confirmConfig ? (
        <ConfirmDialog
          open
          title={confirmConfig.title}
          description={confirmConfig.description}
          confirmLabel={confirmConfig.confirmLabel}
          destructive={confirmConfig.destructive}
          busy={busyId !== null}
          onConfirm={() => runAction(pendingAction.action, pendingAction.page)}
          onCancel={() => setPendingAction(null)}
        />
      ) : null}
    </div>
  );
}

function PageRowActions({ page, publicHref, canPublishPage, canArchivePage, busy, onAction }) {
  const linkClass =
    "inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10";

  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      <Link href={`/dashboard/pages/${page.id}/edit`} className={linkClass}>
        Edit
      </Link>
      {publicHref ? (
        <a href={publicHref} target="_blank" rel="noopener noreferrer" className={linkClass}>
          View live
        </a>
      ) : null}
      {canPublishPage && page.status !== "published" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction("publish")}
          className="inline-flex rounded-[2px] bg-navy px-3 py-1.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-light disabled:opacity-60"
        >
          Publish
        </button>
      ) : null}
      {canArchivePage && page.status === "published" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction("archive")}
          className="inline-flex rounded-[2px] border border-navy/30 px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:opacity-60"
        >
          Archive
        </button>
      ) : null}
      <button
        type="button"
        disabled={busy}
        onClick={() => onAction("delete")}
        className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:opacity-60"
      >
        Delete
      </button>
    </div>
  );
}
