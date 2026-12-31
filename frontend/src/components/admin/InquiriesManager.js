"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import { INQUIRY_STATUS_OPTIONS } from "@/lib/admin/inquiries";
import InquiryStatusBadge from "./InquiryStatusBadge";

export default function InquiriesManager({ inquiries, meta, query, status, notice }) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(query);
  const debounceRef = useRef(null);

  const navigate = useCallback(
    (params) => {
      const searchParams = new URLSearchParams();
      if (params.search) searchParams.set("q", params.search);
      if (params.status) searchParams.set("status", params.status);
      if (params.page && params.page > 1) searchParams.set("page", String(params.page));
      const suffix = searchParams.toString();
      router.push(suffix ? `/dashboard/inquiries?${suffix}` : "/dashboard/inquiries");
    },
    [router],
  );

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

  const hasFilters = Boolean(query || status);
  const total = meta?.total ?? inquiries.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const selectClass =
    "mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy focus:border-copper sm:w-48";

  return (
    <div>
      {notice ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border border-stone bg-white/60 p-5 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="inquiries-search" className="block text-sm font-medium text-navy">
            Search name, email or subject
          </label>
          <input
            id="inquiries-search"
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search inquiries…"
            className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy placeholder:text-muted/60 focus:border-copper"
          />
        </div>
        <div>
          <label htmlFor="inquiries-status" className="block text-sm font-medium text-navy">
            Status
          </label>
          <select id="inquiries-status" value={status} onChange={handleStatusChange} className={selectClass}>
            {INQUIRY_STATUS_OPTIONS.map((option) => (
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
            ? "No inquiries match your filters."
            : "No inquiries yet."
          : `${total} ${total === 1 ? "inquiry" : "inquiries"}${hasFilters ? " matching your filters" : ""}`}
      </p>

      {inquiries.length === 0 ? (
        <div className="mt-6 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
          {hasFilters ? (
            <>
              <h2 className="font-serif text-2xl text-navy">No results found</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                No inquiries match your current search and filters. Try different terms or clear the filters.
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
              <h2 className="font-serif text-2xl text-navy">Your inbox is empty</h2>
              <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted">
                New inquiries from the public contact form will appear here.
              </p>
            </>
          )}
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-stone border border-stone bg-white/60" aria-label="Inquiries">
          {inquiries.map((inquiry) => (
            <li key={inquiry.id}>
              <Link
                href={`/dashboard/inquiries/${inquiry.id}`}
                className={cn(
                  "group block px-5 py-4 transition-colors hover:bg-copper/5 sm:px-6",
                  inquiry.status === "new" && "border-l-2 border-l-copper",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="font-serif text-lg text-navy group-hover:underline group-hover:decoration-copper group-hover:underline-offset-4">
                        {inquiry.name}
                      </span>
                      <span className="text-sm text-muted">{inquiry.email}</span>
                    </p>
                    <p className="mt-1 font-medium text-navy/90">
                      {inquiry.subject || "No subject"}
                    </p>
                    <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted">
                      {inquiry.message_preview}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <InquiryStatusBadge status={inquiry.status} />
                    <span className="text-sm text-muted">{formatDate(inquiry.created_at)}</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {lastPage > 1 ? (
        <nav aria-label="Inquiries pagination" className="mt-8 flex items-center justify-between gap-4">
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
    </div>
  );
}
