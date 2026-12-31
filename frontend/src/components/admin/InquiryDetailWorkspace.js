"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { INQUIRY_STATUS_LABELS } from "@/lib/admin/inquiries";
import ConfirmDialog from "./ConfirmDialog";
import InquiryStatusBadge from "./InquiryStatusBadge";

const STATUS_VALUES = ["new", "in_progress", "responded"];

export default function InquiryDetailWorkspace({ inquiry }) {
  const router = useRouter();
  const [status, setStatus] = useState(inquiry.status);
  const [savedStatus, setSavedStatus] = useState(inquiry.status);
  const [notes, setNotes] = useState(inquiry.admin_notes ?? "");
  const [savedNotes, setSavedNotes] = useState(inquiry.admin_notes ?? "");
  const [handler, setHandler] = useState(inquiry.handler ?? null);
  const [handledAt, setHandledAt] = useState(inquiry.handled_at ?? null);
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");
  const [busy, setBusy] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function readEnvelope(response) {
    return response.json().catch(() => null);
  }

  function failFromResponse(responseStatus, payload, fallback) {
    if (responseStatus === 401) {
      router.push(`/login?next=${encodeURIComponent(`/dashboard/inquiries/${inquiry.id}`)}`);
      return;
    }
    if (responseStatus === 403) {
      setGeneralError("You do not have permission to perform this action.");
      return;
    }
    if (responseStatus === 404) {
      setGeneralError("This inquiry could not be found. It may have been deleted.");
      return;
    }
    setGeneralError(payload?.message || fallback);
  }

  async function patchInquiry(body, successMessage) {
    const response = await fetch(`/api/admin/inquiries/${inquiry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await readEnvelope(response);

    if (!response.ok || payload?.success === false) {
      failFromResponse(response.status, payload, "The inquiry could not be updated. Please try again.");
      return null;
    }

    setNotice(successMessage);
    if (payload.data?.handler) {
      setHandler(payload.data.handler);
    }
    if (payload.data?.handled_at) {
      setHandledAt(payload.data.handled_at);
    }
    return payload.data;
  }

  async function handleStatusSave(event) {
    event.preventDefault();
    if (busy) return;
    setBusy("status");
    setGeneralError("");
    setNotice("");

    try {
      const updated = await patchInquiry({ status }, "Status updated successfully.");
      if (updated) {
        setSavedStatus(updated.status);
        router.refresh();
      }
    } catch {
      setGeneralError("The Pathway service is unavailable. Your change has not been saved — please try again.");
    } finally {
      setBusy("");
    }
  }

  async function handleNotesSave(event) {
    event.preventDefault();
    if (busy) return;
    setBusy("notes");
    setGeneralError("");
    setNotice("");

    try {
      const updated = await patchInquiry(
        { admin_notes: notes.trim() || null },
        "Internal notes saved.",
      );
      if (updated) {
        setSavedNotes(updated.admin_notes ?? "");
        router.refresh();
      }
    } catch {
      setGeneralError("The Pathway service is unavailable. Your notes have not been saved — please try again.");
    } finally {
      setBusy("");
    }
  }

  async function handleDelete() {
    if (busy) return;
    setBusy("delete");
    setGeneralError("");

    try {
      const response = await fetch(`/api/admin/inquiries/${inquiry.id}`, { method: "DELETE" });
      const payload = await readEnvelope(response);

      if (response.ok && payload?.success !== false) {
        setDeleteOpen(false);
        router.push("/dashboard/inquiries?notice=deleted");
        router.refresh();
        return;
      }

      failFromResponse(response.status, payload, "The inquiry could not be deleted. Please try again.");
      setDeleteOpen(false);
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again.");
      setDeleteOpen(false);
    } finally {
      setBusy("");
    }
  }

  async function copyEmail() {
    setCopyFeedback("");
    try {
      await navigator.clipboard.writeText(inquiry.email);
      setCopyFeedback("Email address copied to clipboard.");
    } catch {
      setCopyFeedback("Copy failed — select and copy the address manually.");
    }
  }

  const statusChanged = status !== savedStatus;
  const notesChanged = notes !== savedNotes;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
            <Link href="/dashboard/inquiries" className="hover:text-navy hover:underline">
              Inquiries
            </Link>
            {" / "}
            {inquiry.subject || "No subject"}
          </p>
          <h1 className="mt-3 break-words font-serif text-4xl leading-tight text-navy">
            {inquiry.subject || "No subject"}
          </h1>
          <p className="mt-2 text-muted">
            From <span className="font-medium text-navy">{inquiry.name}</span> ·{" "}
            {formatDate(inquiry.created_at)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <InquiryStatusBadge status={savedStatus} />
          <Link
            href="/dashboard/inquiries"
            className="rounded-[2px] border border-stone px-4 py-2 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
          >
            Back to inbox
          </Link>
        </div>
      </div>

      {notice ? (
        <div role="status" className="mt-8 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      {generalError ? (
        <div role="alert" className="mt-8 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Action failed</p>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <section aria-labelledby="message-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
            <h2 id="message-heading" className="font-serif text-2xl text-navy">
              Message
            </h2>
            <p className="mt-5 whitespace-pre-wrap break-words leading-relaxed text-navy/90">
              {inquiry.message}
            </p>
          </section>

          <section aria-labelledby="notes-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
            <h2 id="notes-heading" className="font-serif text-2xl text-navy">
              Internal notes
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Private to the Pathway team. Notes are never shown on the public website or in API responses to visitors.
            </p>
            <form onSubmit={handleNotesSave} className="mt-5">
              <label htmlFor="inquiry-notes" className="block text-sm font-medium text-navy">
                Notes for the team
              </label>
              <textarea
                id="inquiry-notes"
                rows={5}
                maxLength={5000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 focus:border-copper"
                placeholder="Add a private note about this inquiry…"
              />
              <div className="mt-2 flex items-center justify-between gap-4">
                <span className="text-xs text-muted">{notes.length} / 5000</span>
                <button
                  type="submit"
                  disabled={busy === "notes" || !notesChanged}
                  className="rounded-[2px] bg-navy px-5 py-2.5 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy === "notes" ? "Saving notes…" : "Save notes"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <section aria-labelledby="sender-heading" className="border border-stone bg-white/60 p-6">
            <h2 id="sender-heading" className="font-serif text-xl text-navy">
              Sender
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted">Name</dt>
                <dd className="mt-0.5 break-words font-medium text-navy">{inquiry.name}</dd>
              </div>
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="mt-0.5 break-all font-medium text-navy">
                  <a href={`mailto:${inquiry.email}`} className="underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy">
                    {inquiry.email}
                  </a>
                </dd>
              </div>
              {inquiry.phone ? (
                <div>
                  <dt className="text-muted">Phone</dt>
                  <dd className="mt-0.5 font-medium text-navy">
                    <a href={`tel:${inquiry.phone.replace(/\s+/g, "")}`} className="underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy">
                      {inquiry.phone}
                    </a>
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-muted">Submitted</dt>
                <dd className="mt-0.5 font-medium text-navy">{formatDate(inquiry.created_at)}</dd>
              </div>
              {handledAt ? (
                <div>
                  <dt className="text-muted">Last handled</dt>
                  <dd className="mt-0.5 font-medium text-navy">
                    {formatDate(handledAt)}
                    {handler?.name ? ` by ${handler.name}` : ""}
                  </dd>
                </div>
              ) : null}
            </dl>
            <button
              type="button"
              onClick={copyEmail}
              className="mt-5 w-full rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              Copy sender email
            </button>
            {copyFeedback ? (
              <p role="status" className="mt-2 text-sm text-success">
                {copyFeedback}
              </p>
            ) : null}
          </section>

          <section aria-labelledby="status-heading-panel" className="border border-stone bg-white/60 p-6">
            <h2 id="status-heading-panel" className="font-serif text-xl text-navy">
              Status
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Current status:{" "}
              <span className="font-medium text-navy">{INQUIRY_STATUS_LABELS[savedStatus] ?? savedStatus}</span>
            </p>
            <form onSubmit={handleStatusSave} className="mt-4">
              <label htmlFor="inquiry-status" className="block text-sm font-medium text-navy">
                Change status
              </label>
              <select
                id="inquiry-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-2.5 text-base text-navy focus:border-copper"
              >
                {STATUS_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {INQUIRY_STATUS_LABELS[value]}
                  </option>
                ))}
                {savedStatus === "archived" ? (
                  <option value="archived">{INQUIRY_STATUS_LABELS.archived}</option>
                ) : null}
              </select>
              <button
                type="submit"
                disabled={busy === "status" || !statusChanged}
                className="mt-3 w-full rounded-[2px] bg-navy px-5 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy === "status" ? "Updating…" : "Update status"}
              </button>
            </form>
          </section>

          <section aria-labelledby="danger-heading" className="border border-error/40 bg-error/5 p-6">
            <h2 id="danger-heading" className="font-serif text-xl text-navy">
              Danger zone
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Deleting permanently removes this inquiry and its internal notes. This cannot be undone.
            </p>
            <button
              type="button"
              disabled={busy === "delete"}
              onClick={() => setDeleteOpen(true)}
              className="mt-4 w-full rounded-[2px] border border-error px-5 py-3 font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:cursor-not-allowed disabled:opacity-60"
            >
              Delete inquiry
            </button>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this inquiry?"
        description="This permanently deletes the inquiry and its internal notes. This cannot be undone."
        confirmLabel="Delete inquiry"
        destructive
        busy={busy === "delete"}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
