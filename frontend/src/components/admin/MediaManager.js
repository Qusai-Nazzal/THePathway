"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import {
  MEDIA_ACCEPT,
  MEDIA_MIME_OPTIONS,
  MEDIA_SORT_OPTIONS,
  formatFileSize,
  mediaUsageTotal,
  mimeTypeLabel,
  validateUploadFile,
} from "@/lib/admin/media";
import ConfirmDialog from "./ConfirmDialog";

let uploadSeq = 0;

export default function MediaManager({ media, meta, query, mimeType, sort, notice }) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(query);
  const [viewMode, setViewMode] = useState("grid");
  const [rowError, setRowError] = useState("");
  const [noticeMessage, setNoticeMessage] = useState(notice ?? "");
  const [selected, setSelected] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [altText, setAltText] = useState("");
  const [uploads, setUploads] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");
  const debounceRef = useRef(null);
  const fileInputRef = useRef(null);
  const lastTriggerRef = useRef(null);
  const closeButtonRef = useRef(null);

  const navigate = useCallback(
    (params) => {
      const searchParams = new URLSearchParams();
      if (params.search) searchParams.set("q", params.search);
      if (params.mimeType) searchParams.set("type", params.mimeType);
      if (params.sort && params.sort !== "newest") searchParams.set("sort", params.sort);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/media?${suffix}` : "/dashboard/media");
    },
    [router],
  );

  useEffect(() => {
    if (searchInput === query) {
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      navigate({ search: searchInput.trim(), mimeType, sort, page: 1 });
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [searchInput, query, mimeType, sort, navigate]);

  function clearFilters() {
    setSearchInput("");
    navigate({ search: "", mimeType: "", sort: "newest", page: 1 });
  }

  // ---- Upload (XHR for progress; cookies ride along same-origin) ----
  function queueFiles(fileList) {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) {
      return;
    }

    const queued = files.map((file) => {
      uploadSeq += 1;
      return {
        uid: uploadSeq,
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: "queued",
        message: validateUploadFile(file),
      };
    });

    setUploads((current) => [...current, ...queued]);
    void processQueue(queued);
  }

  async function processQueue(initialQueue) {
    if (uploading) {
      return;
    }
    setUploading(true);
    let queue = initialQueue;

    // Process sequentially; each entry is uploaded exactly once.
    for (const entry of queue) {
      if (entry.message) {
        setUploads((current) =>
          current.map((item) =>
            item.uid === entry.uid ? { ...item, status: "error" } : item,
          ),
        );
        continue;
      }

      await uploadOne(entry);
    }

    setUploading(false);
    router.refresh();
  }

  function uploadOne(entry) {
    return new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", entry.file);
      if (altText.trim()) {
        formData.append("alt_text", altText.trim());
      }

      setUploads((current) =>
        current.map((item) =>
          item.uid === entry.uid ? { ...item, status: "uploading", progress: 0 } : item,
        ),
      );

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setUploads((current) =>
            current.map((item) =>
              item.uid === entry.uid ? { ...item, progress } : item,
            ),
          );
        }
      };

      xhr.onload = () => {
        let payload = null;
        try {
          payload = JSON.parse(xhr.responseText);
        } catch {
          payload = null;
        }

        if (xhr.status === 401) {
          router.push(`/login?next=${encodeURIComponent("/dashboard/media")}`);
          setUploads((current) =>
            current.map((item) =>
              item.uid === entry.uid
                ? { ...item, status: "error", message: "Your session has expired. Please sign in again." }
                : item,
            ),
          );
          resolve();
          return;
        }

        if (xhr.status >= 200 && xhr.status < 300 && payload?.success !== false) {
          setUploads((current) =>
            current.map((item) =>
              item.uid === entry.uid ? { ...item, status: "done", progress: 100, message: "" } : item,
            ),
          );
          setNoticeMessage("Upload complete. The media library has been refreshed.");
        } else {
          const message =
            payload?.errors?.file?.[0] ||
            payload?.message ||
            "The upload failed. Please try again.";
          setUploads((current) =>
            current.map((item) =>
              item.uid === entry.uid ? { ...item, status: "error", message } : item,
            ),
          );
        }
        resolve();
      };

      xhr.onerror = () => {
        setUploads((current) =>
          current.map((item) =>
            item.uid === entry.uid
              ? { ...item, status: "error", message: "The upload failed. Check your connection and try again." }
              : item,
          ),
        );
        resolve();
      };

      xhr.open("POST", "/api/admin/media");
      xhr.withCredentials = true;
      xhr.setRequestHeader("Accept", "application/json");
      xhr.send(formData);
    });
  }

  // ---- Selection / detail panel ----
  function openDetail(item, event) {
    lastTriggerRef.current = event?.currentTarget ?? null;
    setCopyFeedback("");
    setSelected(item);
  }

  function closeDetail() {
    setSelected(null);
    lastTriggerRef.current?.focus?.();
  }

  useEffect(() => {
    if (selected) {
      closeButtonRef.current?.focus();
    }
  }, [selected]);

  useEffect(() => {
    if (!selected) {
      return;
    }
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeDetail();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selected]);

  async function copyUrl(item) {
    setCopyFeedback("");
    try {
      await navigator.clipboard.writeText(item.url);
      setCopyFeedback("Public URL copied to clipboard.");
    } catch {
      setCopyFeedback("Copy failed — select and copy the URL manually.");
    }
  }

  async function runDelete(item) {
    setDeleting(true);
    setRowError("");

    try {
      const response = await fetch(`/api/admin/media/${item.id}`, { method: "DELETE" });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setDeleteTarget(null);
        if (selected?.id === item.id) {
          setSelected(null);
        }
        setNoticeMessage("Media deleted successfully.");
        router.refresh();
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/media")}`);
        return;
      }

      if (response.status === 403) {
        setRowError(
          payload?.message ||
            "This media is used as a featured image and cannot be deleted. Change the featured image on the content first.",
        );
      } else if (response.status === 404) {
        setRowError("That media could not be found. It may have been deleted already.");
        router.refresh();
      } else {
        setRowError(payload?.message || "The media could not be deleted. Please try again.");
      }
    } catch {
      setRowError("The Pathway service is unavailable. Please try again.");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  const hasFilters = Boolean(query || mimeType || (sort && sort !== "newest"));
  const total = meta?.total ?? media.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;
  const selectedUsage = selected ? mediaUsageTotal(selected) : 0;

  const selectClass =
    "mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy focus:border-copper sm:w-48";

  return (
    <div>
      {noticeMessage ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{noticeMessage}</p>
        </div>
      ) : null}

      {rowError ? (
        <div role="alert" className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Action failed</p>
          <p className="mt-1 leading-relaxed text-muted">{rowError}</p>
        </div>
      ) : null}

      {/* Upload */}
      <section aria-labelledby="upload-heading" className="border border-stone bg-white/60 p-5 sm:p-6">
        <h2 id="upload-heading" className="font-serif text-xl text-navy">
          Upload images
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          JPEG, PNG, WebP or GIF, up to 10 MB per file. Files are stored under generated names — your original filename is kept only as a label.
        </p>

        <div
          role="button"
          tabIndex={0}
          aria-label="Upload images: drag and drop files here, or press Enter to browse"
          onClick={() => !uploading && fileInputRef.current?.click()}
          onKeyDown={(event) => {
            if ((event.key === "Enter" || event.key === " ") && !uploading) {
              event.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragActive(false);
            if (!uploading) {
              queueFiles(event.dataTransfer.files);
            }
          }}
          className={cn(
            "mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[2px] border-2 border-dashed px-6 py-10 text-center transition-colors",
            dragActive ? "border-copper bg-copper/10" : "border-stone hover:border-copper/60 hover:bg-copper/5",
          )}
        >
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-8 w-8 text-copper"
          >
            <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M4.5 17.5 10 12l3.5 3.5L17 12l2.5 2.5" />
          </svg>
          <span className="font-medium text-navy">
            {uploading ? "Uploading…" : "Drag images here, or click to browse"}
          </span>
          <span className="text-sm text-muted">You can select multiple files at once.</span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={MEDIA_ACCEPT}
          multiple
          disabled={uploading}
          onChange={(event) => {
            queueFiles(event.target.files);
            event.target.value = "";
          }}
          className="sr-only"
          aria-label="Choose image files to upload"
        />

        <div className="mt-4 max-w-md">
          <label htmlFor="upload-alt-text" className="block text-sm font-medium text-navy">
            Alt text for these uploads <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="upload-alt-text"
            type="text"
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            maxLength={255}
            placeholder="Describe the image for screen readers"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>

        {uploads.length > 0 ? (
          <ul className="mt-5 space-y-2" aria-label="Upload progress">
            {uploads.map((upload) => (
              <li key={upload.uid} className="rounded-[2px] border border-stone bg-white px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-medium text-navy">{upload.name}</span>
                  <span className="text-xs text-muted">{formatFileSize(upload.size)}</span>
                </div>
                {upload.status === "uploading" || upload.status === "queued" ? (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone/50" role="progressbar" aria-valuenow={upload.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`Uploading ${upload.name}`}>
                    <div className="h-full bg-copper transition-all" style={{ width: `${upload.progress}%` }} />
                  </div>
                ) : null}
                <p
                  role="status"
                  className={cn(
                    "mt-1.5 text-sm",
                    upload.status === "done" && "text-success",
                    upload.status === "error" && "text-error",
                    (upload.status === "queued" || upload.status === "uploading") && "text-muted",
                  )}
                >
                  {upload.status === "queued" && "Waiting…"}
                  {upload.status === "uploading" && `Uploading… ${upload.progress}%`}
                  {upload.status === "done" && "Uploaded successfully."}
                  {upload.status === "error" && (upload.message || "Upload failed.")}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Filters */}
      <div className="mt-10 flex flex-col gap-4 border border-stone bg-white/60 p-5 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-56 flex-1">
          <label htmlFor="media-search" className="block text-sm font-medium text-navy">
            Search by filename
          </label>
          <input
            id="media-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search media…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        <div>
          <label htmlFor="media-type" className="block text-sm font-medium text-navy">
            File type
          </label>
          <select
            id="media-type"
            value={mimeType}
            onChange={(event) => navigate({ search: query, mimeType: event.target.value, sort, page: 1 })}
            className={selectClass}
          >
            {MEDIA_MIME_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="media-sort" className="block text-sm font-medium text-navy">
            Sort by
          </label>
          <select
            id="media-sort"
            value={sort || "newest"}
            onChange={(event) => navigate({ search: query, mimeType, sort: event.target.value, page: 1 })}
            className={selectClass}
          >
            {MEDIA_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="block text-sm font-medium text-navy">View</span>
          <div className="mt-2 flex gap-2" role="group" aria-label="View mode">
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              className={cn(
                "rounded-[2px] border px-4 py-2.5 font-medium transition-colors",
                viewMode === "grid"
                  ? "border-navy bg-navy text-ivory"
                  : "border-stone text-navy hover:border-copper hover:bg-copper/10",
              )}
            >
              Grid
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={cn(
                "rounded-[2px] border px-4 py-2.5 font-medium transition-colors",
                viewMode === "list"
                  ? "border-navy bg-navy text-ivory"
                  : "border-stone text-navy hover:border-copper hover:bg-copper/10",
              )}
            >
              List
            </button>
          </div>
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
            ? "No media matches your filters."
            : "No media yet."
          : `${total} ${total === 1 ? "image" : "images"}${hasFilters ? " matching your filters" : ""}`}
      </p>

      {media.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          <h2 className="font-serif text-2xl text-navy">
            {hasFilters ? "No results found" : "The library is empty"}
          </h2>
          <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
            {hasFilters
              ? "No media matches your current search and filters. Try different terms or clear the filters."
              : "Upload your first image above — it can then be featured on pages, articles and services."}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-6 rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory hover:bg-navy-light"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : viewMode === "grid" ? (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {media.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={(event) => openDetail(item, event)}
                aria-haspopup="dialog"
                className={cn(
                  "group w-full overflow-hidden rounded-[2px] border border-stone bg-white text-left transition-colors hover:border-copper",
                  selected?.id === item.id && "border-copper ring-2 ring-copper/50",
                )}
              >
                <span className="block aspect-[4/3] overflow-hidden bg-stone/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.alt_text || item.original_name || ""}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                </span>
                <span className="block px-3 py-2.5">
                  <span className="block truncate text-sm font-medium text-navy">
                    {item.original_name || "Untitled image"}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {mimeTypeLabel(item.mime_type)} · {formatFileSize(item.size)}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">{formatDate(item.created_at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 overflow-hidden border border-stone bg-white/60">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-stone bg-white/80 text-xs font-semibold uppercase tracking-wide text-muted">
                  <th scope="col" className="px-5 py-3">Image</th>
                  <th scope="col" className="px-5 py-3">Type</th>
                  <th scope="col" className="px-5 py-3">Size</th>
                  <th scope="col" className="px-5 py-3">Uploaded</th>
                  <th scope="col" className="px-5 py-3">In use</th>
                  <th scope="col" className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone/60">
                {media.map((item) => (
                  <tr key={item.id} className={cn("transition-colors hover:bg-copper/5", selected?.id === item.id && "bg-copper/5")}>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={(event) => openDetail(item, event)}
                        aria-haspopup="dialog"
                        className="flex items-center gap-3 text-left"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt=""
                          loading="lazy"
                          className="h-11 w-16 shrink-0 rounded-[2px] border border-stone object-cover"
                        />
                        <span className="max-w-56 truncate font-medium text-navy hover:underline hover:decoration-copper hover:underline-offset-4">
                          {item.original_name || "Untitled image"}
                        </span>
                      </button>
                    </td>
                    <td className="px-5 py-3 text-sm text-muted">{mimeTypeLabel(item.mime_type)}</td>
                    <td className="px-5 py-3 text-sm text-muted">{formatFileSize(item.size)}</td>
                    <td className="px-5 py-3 text-sm text-muted">{formatDate(item.created_at)}</td>
                    <td className="px-5 py-3 text-sm text-muted">
                      {mediaUsageTotal(item) === 0
                        ? "Not used"
                        : `${item.featured_counts?.pages ?? 0} pages · ${item.featured_counts?.posts ?? 0} posts · ${item.featured_counts?.services ?? 0} services`}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={(event) => openDetail(item, event)}
                          aria-haspopup="dialog"
                          className="inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory"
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
        </div>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Media pagination" className="mt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => navigate({ search: query, mimeType, sort, page: currentPage - 1 })}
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
            onClick={() => navigate({ search: query, mimeType, sort, page: currentPage + 1 })}
            className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      ) : null}

      {/* Detail drawer */}
      {selected ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close media details"
            onClick={closeDetail}
            className="absolute inset-0 bg-navy/50"
          />
        </div>
      ) : null}
      {selected ? (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="media-detail-title"
          className="fixed inset-y-0 right-0 z-[61] flex w-full max-w-md flex-col overflow-y-auto border-l border-stone bg-white shadow-soft"
        >
          <div className="flex items-start justify-between gap-4 border-b border-stone px-6 py-5">
            <h2 id="media-detail-title" className="min-w-0 truncate font-serif text-xl text-navy">
              {selected.original_name || "Image details"}
            </h2>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeDetail}
              aria-label="Close media details"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] text-navy transition-colors hover:bg-navy/5"
            >
              <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="px-6 py-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selected.url}
              alt={selected.alt_text || selected.original_name || "Media preview"}
              className="aspect-[4/3] w-full rounded-[2px] border border-stone bg-stone/20 object-contain"
            />

            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between gap-6 border-b border-stone/70 pb-3">
                <dt className="text-muted">Filename</dt>
                <dd className="break-all text-right font-medium text-navy">{selected.original_name || "—"}</dd>
              </div>
              <div className="flex justify-between gap-6 border-b border-stone/70 pb-3">
                <dt className="text-muted">Type</dt>
                <dd className="text-right font-medium text-navy">
                  {mimeTypeLabel(selected.mime_type)} <span className="font-normal text-muted">({selected.mime_type})</span>
                </dd>
              </div>
              <div className="flex justify-between gap-6 border-b border-stone/70 pb-3">
                <dt className="text-muted">File size</dt>
                <dd className="font-medium text-navy">{formatFileSize(selected.size)}</dd>
              </div>
              {selected.width && selected.height ? (
                <div className="flex justify-between gap-6 border-b border-stone/70 pb-3">
                  <dt className="text-muted">Dimensions</dt>
                  <dd className="font-medium text-navy">
                    {selected.width} × {selected.height} px
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-6 border-b border-stone/70 pb-3">
                <dt className="text-muted">Uploaded</dt>
                <dd className="font-medium text-navy">{formatDate(selected.created_at)}</dd>
              </div>
              {selected.alt_text ? (
                <div className="flex justify-between gap-6 border-b border-stone/70 pb-3">
                  <dt className="text-muted">Alt text</dt>
                  <dd className="text-right font-medium text-navy">{selected.alt_text}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-6">
                <dt className="text-muted">In use as featured image</dt>
                <dd className="text-right font-medium text-navy">
                  {selectedUsage === 0
                    ? "Nowhere"
                    : `${selected.featured_counts?.pages ?? 0} pages · ${selected.featured_counts?.posts ?? 0} posts · ${selected.featured_counts?.services ?? 0} services`}
                </dd>
              </div>
            </dl>

            <div className="mt-6">
              <span className="block text-sm font-medium text-navy">Public URL</span>
              <p className="mt-1 break-all font-mono text-xs leading-relaxed text-muted">{selected.url}</p>
              <button
                type="button"
                onClick={() => copyUrl(selected)}
                className="mt-3 rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
              >
                Copy URL
              </button>
              {copyFeedback ? (
                <p role="status" className="mt-2 text-sm text-success">
                  {copyFeedback}
                </p>
              ) : null}
            </div>

            <div className="mt-8 border-t border-stone pt-6">
              {selectedUsage > 0 ? (
                <p role="note" className="rounded-[2px] border border-warning/50 bg-warning/5 px-4 py-3 text-sm leading-relaxed text-navy">
                  This image is the featured image for existing content, so it cannot be deleted. Remove or replace it on the content first.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(selected)}
                  className="w-full rounded-[2px] border border-error px-5 py-3 font-medium text-error transition-colors hover:bg-error hover:text-ivory"
                >
                  Delete image
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          open
          title={`Delete “${deleteTarget.original_name || "this image"}”?`}
          description={
            mediaUsageTotal(deleteTarget) > 0
              ? "This image is used as a featured image and cannot be deleted. Remove or replace it on the content that uses it first."
              : "This permanently deletes the image file from the media library. This cannot be undone."
          }
          confirmLabel="Delete image"
          destructive
          busy={deleting}
          onConfirm={() => runDelete(deleteTarget)}
          onCancel={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}
