"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { publicServiceHref } from "@/lib/admin/services";
import ConfirmDialog from "./ConfirmDialog";
import VisibilityBadge from "./VisibilityBadge";

const VISIBILITY_OPTIONS = [
  { value: "", label: "All services" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
];

export default function ServicesManager({ services, meta, query, visibility, notice }) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(query);
  const [rowError, setRowError] = useState("");
  const [pendingAction, setPendingAction] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const debounceRef = useRef(null);

  const navigate = useCallback(
    (params) => {
      const searchParams = new URLSearchParams();
      if (params.search) searchParams.set("q", params.search);
      if (params.visibility) searchParams.set("visibility", params.visibility);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/services?${suffix}` : "/dashboard/services");
    },
    [router],
  );

  useEffect(() => {
    if (searchInput === query) {
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: searchInput.trim(), visibility, page: 1 });
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [searchInput, query, visibility, navigate]);

  function handleVisibilityChange(event) {
    navigate({ search: query, visibility: event.target.value, page: 1 });
  }

  function clearFilters() {
    setSearchInput("");
    navigate({ search: "", visibility: "", page: 1 });
  }

  async function runAction(action, service) {
    const busyKey = `${action}-${service.id}`;
    setBusyId(busyKey);
    setRowError("");

    try {
      const response =
        action === "delete"
          ? await fetch(`/api/admin/services/${service.id}`, { method: "DELETE" })
          : await fetch(`/api/admin/services/${service.id}/visibility`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ is_visible: action === "show" }),
            });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setPendingAction(null);
        router.refresh();
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/services")}`);
        return;
      }

      if (response.status === 403) {
        setRowError("You do not have permission to perform this action.");
      } else if (response.status === 404) {
        setRowError("That service could not be found. It may have been deleted.");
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

  function handleToggle(service) {
    if (service.is_visible) {
      setPendingAction({ action: "hide", service });
    } else {
      runAction("show", service);
    }
  }

  const hasFilters = Boolean(query || visibility);
  const total = meta?.total ?? services.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const confirmConfig = pendingAction
    ? {
        hide: {
          title: "Hide this service?",
          description: `"${pendingAction.service.title}" will be removed from the public website immediately. Its content is kept and it can be shown again at any time.`,
          confirmLabel: "Hide service",
          destructive: false,
        },
        delete: {
          title: "Delete this service?",
          description: `"${pendingAction.service.title}" will be permanently deleted, including its category assignments. This cannot be undone.`,
          confirmLabel: "Delete service",
          destructive: true,
        },
      }[pendingAction.action]
    : null;

  const selectClass =
    "mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy focus:border-copper sm:w-48";

  return (
    <div>
      {notice ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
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
          <label htmlFor="services-search" className="block text-sm font-medium text-navy">
            Search by title
          </label>
          <input
            id="services-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search services…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        <div>
          <label htmlFor="services-visibility" className="block text-sm font-medium text-navy">
            Visibility
          </label>
          <select id="services-visibility" value={visibility} onChange={handleVisibilityChange} className={selectClass}>
            {VISIBILITY_OPTIONS.map((option) => (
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
            ? "No services match your filters."
            : "No services yet."
          : `${total} ${total === 1 ? "service" : "services"}${hasFilters ? " matching your filters" : ""}`}
      </p>

      {services.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          {hasFilters ? (
            <>
              <h2 className="font-serif text-2xl text-navy">No results found</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                No services match your current search and filters. Try different terms or clear the filters.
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
              <h2 className="font-serif text-2xl text-navy">No services yet</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                Create your first service to present what Pathway offers on the public website.
              </p>
              <Link
                href="/dashboard/services/create"
                className="mt-6 inline-flex rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
              >
                Create your first service
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="mt-6 hidden overflow-hidden border border-stone bg-white/60 md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-stone bg-white/80 text-xs font-semibold uppercase tracking-wide text-muted">
                  <th scope="col" className="px-5 py-3">Title</th>
                  <th scope="col" className="px-5 py-3">Visibility</th>
                  <th scope="col" className="px-5 py-3">Order</th>
                  <th scope="col" className="px-5 py-3">Updated</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60">
                {services.map((service) => (
                  <tr key={service.id} className="transition-colors hover:bg-copper/5">
                    <td className="px-5 py-4">
                      <Link
                        href={`/dashboard/services/${service.id}/edit`}
                        className="font-serif text-lg text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                      >
                        {service.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-muted">/services/{service.slug}</p>
                    </td>
                    <td className="px-5 py-4">
                      <VisibilityBadge isVisible={service.is_visible} />
                    </td>
                    <td className="px-5 py-4 text-sm text-muted">{service.sort_order}</td>
                    <td className="px-5 py-4 text-sm text-muted">{formatDate(service.updated_at)}</td>
                    <td className="px-5 py-4">
                      <ServiceRowActions
                        service={service}
                        busy={busyId?.endsWith(String(service.id))}
                        onToggle={() => handleToggle(service)}
                        onDelete={() => setPendingAction({ action: "delete", service })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-6 space-y-4 md:hidden">
            {services.map((service) => (
              <li key={service.id} className="border border-stone bg-white/60 p-5">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/dashboard/services/${service.id}/edit`}
                    className="font-serif text-lg leading-snug text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                  >
                    {service.title}
                  </Link>
                  <VisibilityBadge isVisible={service.is_visible} />
                </div>
                <p className="mt-1 font-mono text-xs text-muted">/services/{service.slug}</p>
                <p className="mt-3 text-sm text-muted">
                  Order {service.sort_order} · Updated {formatDate(service.updated_at)}
                </p>
                <div className="mt-4">
                  <ServiceRowActions
                    service={service}
                    busy={busyId?.endsWith(String(service.id))}
                    onToggle={() => handleToggle(service)}
                    onDelete={() => setPendingAction({ action: "delete", service })}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Services pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => navigate({ search: query, visibility, page: currentPage - 1 })}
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
            onClick={() => navigate({ search: query, visibility, page: currentPage + 1 })}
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
          onConfirm={() => runAction(pendingAction.action, pendingAction.service)}
          onCancel={() => setPendingAction(null)}
        />
      ) : null}
    </div>
  );
}

function ServiceRowActions({ service, busy, onToggle, onDelete }) {
  const linkClass =
    "inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10";
  const publicHref = publicServiceHref(service);

  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      <Link href={`/dashboard/services/${service.id}/edit`} className={linkClass}>
        Edit
      </Link>
      {publicHref ? (
        <a href={publicHref} target="_blank" rel="noopener noreferrer" className={linkClass}>
          View live
        </a>
      ) : null}
      <button
        type="button"
        disabled={busy}
        onClick={onToggle}
        aria-label={service.is_visible ? `Hide ${service.title}` : `Show ${service.title}`}
        className="inline-flex rounded-[2px] border border-navy/30 px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:opacity-60"
      >
        {service.is_visible ? "Hide" : "Show"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={onDelete}
        className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:opacity-60"
      >
        Delete
      </button>
    </div>
  );
}
