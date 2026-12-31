"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import ConfirmDialog from "./ConfirmDialog";

export default function CategoriesManager({ categories, meta, query, notice }) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(query);
  const [rowError, setRowError] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const debounceRef = useRef(null);

  const navigate = useCallback(
    (params) => {
      const searchParams = new URLSearchParams();
      if (params.search) searchParams.set("q", params.search);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/categories?${suffix}` : "/dashboard/categories");
    },
    [router],
  );

  useEffect(() => {
    if (searchInput === query) {
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: searchInput.trim(), page: 1 });
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [searchInput, query, navigate]);

  function clearSearch() {
    setSearchInput("");
    navigate({ search: "", page: 1 });
  }

  async function runDelete(category) {
    setBusyId(category.id);
    setRowError("");

    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setPendingDelete(null);
        router.refresh();
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/categories")}`);
        return;
      }

      if (response.status === 403) {
        setRowError("You do not have permission to delete categories.");
      } else if (response.status === 404) {
        setRowError("That category could not be found. It may have been deleted.");
        router.refresh();
      } else {
        setRowError(payload?.message || "The category could not be deleted. Please try again.");
      }
    } catch {
      setRowError("The Pathway service is unavailable. Please try again.");
    } finally {
      setBusyId(null);
      setPendingDelete(null);
    }
  }

  const total = meta?.total ?? categories.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const deleteDescription = pendingDelete
    ? (() => {
        const parts = [];
        if (pendingDelete.posts_count > 0) {
          parts.push(
            `${pendingDelete.posts_count} ${pendingDelete.posts_count === 1 ? "article is" : "articles are"} currently assigned to this category. Deleting the category removes only the assignment — the articles themselves are kept and will simply have one fewer category.`,
          );
        }
        if (pendingDelete.services_count > 0) {
          parts.push(
            `${pendingDelete.services_count} ${pendingDelete.services_count === 1 ? "service is" : "services are"} also assigned and will lose this category too.`,
          );
        }
        if (parts.length === 0) {
          parts.push("No articles or services are assigned to this category.");
        }
        parts.push("This cannot be undone.");
        return parts.join(" ");
      })()
    : null;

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
          <label htmlFor="categories-search" className="block text-sm font-medium text-navy">
            Search by name
          </label>
          <input
            id="categories-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search categories…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        {query ? (
          <button
            type="button"
            onClick={clearSearch}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
          >
            Clear search
          </button>
        ) : null}
      </div>

      <p className="mt-4 text-sm text-muted" role="status">
        {total === 0
          ? query
            ? "No categories match your search."
            : "No categories yet."
          : `${total} ${total === 1 ? "category" : "categories"}${query ? " matching your search" : ""}`}
      </p>

      {categories.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          {query ? (
            <>
              <h2 className="font-serif text-2xl text-navy">No results found</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                No categories match “{query}”. Try a different search.
              </p>
              <button
                type="button"
                onClick={clearSearch}
                className="mt-6 rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
              >
                Clear search
              </button>
            </>
          ) : (
            <>
              <h2 className="font-serif text-2xl text-navy">No categories yet</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                Create your first category to organise Insights articles. Articles can belong to several categories.
              </p>
              <Link
                href="/dashboard/categories/create"
                className="mt-6 inline-flex rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
              >
                Create your first category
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
                  <th scope="col" className="px-5 py-3">Name</th>
                  <th scope="col" className="px-5 py-3">Description</th>
                  <th scope="col" className="px-5 py-3">Articles</th>
                  <th scope="col" className="px-5 py-3">Updated</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60">
                {categories.map((category) => (
                  <tr key={category.id} className="transition-colors hover:bg-copper/5">
                    <td className="px-5 py-4">
                      <Link
                        href={`/dashboard/categories/${category.id}/edit`}
                        className="font-serif text-lg text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                      >
                        {category.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-muted">/{category.slug}</p>
                    </td>
                    <td className="max-w-xs px-5 py-4 text-sm text-muted">
                      <span className="line-clamp-2">{category.description || "—"}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-navy">{category.posts_count ?? 0}</td>
                    <td className="px-5 py-4 text-sm text-muted">{formatDate(category.updated_at)}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Link
                          href={`/dashboard/categories/${category.id}/edit`}
                          className="inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === category.id}
                          onClick={() => setPendingDelete(category)}
                          className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:opacity-60"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-6 space-y-4 md:hidden">
            {categories.map((category) => (
              <li key={category.id} className="border border-stone bg-white/60 p-5">
                <Link
                  href={`/dashboard/categories/${category.id}/edit`}
                  className="font-serif text-lg leading-snug text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                >
                  {category.name}
                </Link>
                <p className="mt-1 font-mono text-xs text-muted">/{category.slug}</p>
                {category.description ? (
                  <p className="mt-2 text-sm leading-relaxed text-muted">{category.description}</p>
                ) : null}
                <p className="mt-3 text-sm text-muted">
                  {category.posts_count ?? 0}{" "}
                  {(category.posts_count ?? 0) === 1 ? "article" : "articles"} · Updated{" "}
                  {formatDate(category.updated_at)}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/categories/${category.id}/edit`}
                    className="inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === category.id}
                    onClick={() => setPendingDelete(category)}
                    className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:opacity-60"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Categories pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => navigate({ search: query, page: currentPage - 1 })}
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
            onClick={() => navigate({ search: query, page: currentPage + 1 })}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      ) : null}

      {pendingDelete ? (
        <ConfirmDialog
          open
          title={`Delete “${pendingDelete.name}”?`}
          description={deleteDescription}
          confirmLabel="Delete category"
          destructive
          busy={busyId !== null}
          onConfirm={() => runDelete(pendingDelete)}
          onCancel={() => setPendingDelete(null)}
        />
      ) : null}
    </div>
  );
}
