"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { canArchive, canPublish } from "@/lib/admin/pages";
import { publicPostHref } from "@/lib/admin/posts";
import ConfirmDialog from "./ConfirmDialog";
import StatusBadge from "./StatusBadge";

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export default function PostsManager({
  posts,
  meta,
  query,
  status,
  category,
  categories = [],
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
      if (params.category) searchParams.set("category", params.category);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/posts?${suffix}` : "/dashboard/posts");
    },
    [router],
  );

  useEffect(() => {
    if (searchInput === query) {
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: searchInput.trim(), status, category, page: 1 });
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [searchInput, query, status, category, navigate]);

  function handleStatusChange(event) {
    navigate({ search: query, status: event.target.value, category, page: 1 });
  }

  function handleCategoryChange(event) {
    navigate({ search: query, status, category: event.target.value, page: 1 });
  }

  function clearFilters() {
    setSearchInput("");
    navigate({ search: "", status: "", category: "", page: 1 });
  }

  async function runAction(action, post) {
    setBusyId(`${action}-${post.id}`);
    setRowError("");

    try {
      const response =
        action === "delete"
          ? await fetch(`/api/admin/posts/${post.id}`, { method: "DELETE" })
          : await fetch(`/api/admin/posts/${post.id}/${action}`, { method: "POST" });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setPendingAction(null);
        router.refresh();
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/posts")}`);
        return;
      }

      if (response.status === 403) {
        setRowError("You do not have permission to perform this action.");
      } else if (response.status === 404) {
        setRowError("That article could not be found. It may have been deleted.");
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

  const hasFilters = Boolean(query || status || category);
  const total = meta?.total ?? posts.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const confirmConfig = pendingAction
    ? {
        publish: {
          title: "Publish this article?",
          description: `"${pendingAction.post.title}" will appear in the public Insights section immediately.`,
          confirmLabel: "Publish article",
          destructive: false,
        },
        archive: {
          title: "Archive this article?",
          description: `"${pendingAction.post.title}" will be hidden from the public Insights section. Its content is kept.`,
          confirmLabel: "Archive article",
          destructive: false,
        },
        delete: {
          title: "Delete this article?",
          description: `"${pendingAction.post.title}" will be permanently deleted. This cannot be undone.`,
          confirmLabel: "Delete article",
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

      <div className="flex flex-col gap-4 border border-stone bg-white/60 p-5 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-56 flex-1">
          <label htmlFor="posts-search" className="block text-sm font-medium text-navy">
            Search by title
          </label>
          <input
            id="posts-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search articles…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        <div>
          <label htmlFor="posts-status" className="block text-sm font-medium text-navy">
            Status
          </label>
          <select id="posts-status" value={status} onChange={handleStatusChange} className={selectClass}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="posts-category" className="block text-sm font-medium text-navy">
            Category
          </label>
          <select
            id="posts-category"
            value={category}
            onChange={handleCategoryChange}
            className={selectClass}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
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
            ? "No articles match your filters."
            : "No articles yet."
          : `${total} ${total === 1 ? "article" : "articles"}${hasFilters ? " matching your filters" : ""}`}
      </p>

      {posts.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          {hasFilters ? (
            <>
              <h2 className="font-serif text-2xl text-navy">No results found</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                No articles match your current search and filters. Try different terms or clear the filters.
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
              <h2 className="font-serif text-2xl text-navy">No articles yet</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                Write your first insight. New articles are saved as drafts and only appear publicly once published.
              </p>
              <Link
                href="/dashboard/posts/create"
                className="mt-6 inline-flex rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
              >
                Create your first article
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
                  <th scope="col" className="px-5 py-3">Categories</th>
                  <th scope="col" className="px-5 py-3">Status</th>
                  <th scope="col" className="px-5 py-3">Published</th>
                  <th scope="col" className="px-5 py-3">Updated</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60">
                {posts.map((post) => {
                  const busy = busyId?.endsWith(String(post.id));
                  return (
                    <tr key={post.id} className="transition-colors hover:bg-copper/5">
                      <td className="px-5 py-4">
                        <Link
                          href={`/dashboard/posts/${post.id}/edit`}
                          className="font-serif text-lg text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                        >
                          {post.title}
                        </Link>
                        <p className="mt-0.5 font-mono text-xs text-muted">/insights/{post.slug}</p>
                      </td>
                      <td className="px-5 py-4">
                        <CategoryChips post={post} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={post.status} />
                      </td>
                      <td className="px-5 py-4 text-sm text-muted">
                        {post.published_at ? formatDate(post.published_at) : "—"}
                      </td>
                      <td className="px-5 py-4 text-sm text-muted">{formatDate(post.updated_at)}</td>
                      <td className="px-5 py-4">
                        <PostRowActions
                          post={post}
                          canPublishPost={isAdminPublish}
                          canArchivePost={isAdminArchive}
                          busy={busy}
                          onAction={(action) => setPendingAction({ action, post })}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="mt-6 space-y-4 md:hidden">
            {posts.map((post) => {
              const busy = busyId?.endsWith(String(post.id));
              return (
                <li key={post.id} className="border border-stone bg-white/60 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/dashboard/posts/${post.id}/edit`}
                      className="font-serif text-lg leading-snug text-navy hover:underline hover:decoration-copper hover:underline-offset-4"
                    >
                      {post.title}
                    </Link>
                    <StatusBadge status={post.status} />
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">/insights/{post.slug}</p>
                  <div className="mt-3">
                    <CategoryChips post={post} />
                  </div>
                  <p className="mt-3 text-sm text-muted">
                    Updated {formatDate(post.updated_at)}
                    {post.published_at ? ` · Published ${formatDate(post.published_at)}` : ""}
                  </p>
                  <div className="mt-4">
                    <PostRowActions
                      post={post}
                      canPublishPost={isAdminPublish}
                      canArchivePost={isAdminArchive}
                      busy={busy}
                      onAction={(action) => setPendingAction({ action, post })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Posts pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => navigate({ search: query, status, category, page: currentPage - 1 })}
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
            onClick={() => navigate({ search: query, status, category, page: currentPage + 1 })}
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
          onConfirm={() => runAction(pendingAction.action, pendingAction.post)}
          onCancel={() => setPendingAction(null)}
        />
      ) : null}
    </div>
  );
}

function CategoryChips({ post }) {
  if (!post.categories?.length) {
    return <span className="text-sm text-muted">No categories</span>;
  }

  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={`Categories for ${post.title}`}>
      {post.categories.map((category) => (
        <li
          key={category.id}
          className="rounded-full border border-stone bg-white/70 px-2.5 py-0.5 text-xs font-medium text-navy"
        >
          {category.name}
        </li>
      ))}
    </ul>
  );
}

function PostRowActions({ post, canPublishPost, canArchivePost, busy, onAction }) {
  const linkClass =
    "inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10";
  const publicHref = publicPostHref(post);

  return (
    <div className="flex flex-wrap gap-2 md:justify-end">
      <Link href={`/dashboard/posts/${post.id}/edit`} className={linkClass}>
        Edit
      </Link>
      {publicHref ? (
        <a href={publicHref} target="_blank" rel="noopener noreferrer" className={linkClass}>
          View live
        </a>
      ) : null}
      {canPublishPost && post.status !== "published" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onAction("publish")}
          className="inline-flex rounded-[2px] bg-navy px-3 py-1.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-light disabled:opacity-60"
        >
          Publish
        </button>
      ) : null}
      {canArchivePost && post.status === "published" ? (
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
