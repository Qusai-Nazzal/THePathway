"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import ConfirmDialog from "./ConfirmDialog";

const LOCATIONS = [
  { value: "header", label: "Header" },
  { value: "footer", label: "Footer" },
];

function emptyForm(location = "header") {
  return {
    label: "",
    url: "",
    location,
    sort_order: "0",
    is_active: true,
    open_in_new_tab: false,
  };
}

function formFromItem(item) {
  return {
    label: item.label ?? "",
    url: item.url ?? "",
    location: item.location ?? "header",
    sort_order: String(item.sort_order ?? 0),
    is_active: Boolean(item.is_active),
    open_in_new_tab: Boolean(item.open_in_new_tab),
  };
}

export default function NavigationManager({ items = [] }) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => emptyForm());
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  function openCreate(location = "header") {
    setEditing(null);
    setForm(emptyForm(location));
    setFieldErrors({});
    setGeneralError("");
    setFormOpen(true);
  }

  function openEdit(item) {
    setEditing(item);
    setForm(formFromItem(item));
    setFieldErrors({});
    setGeneralError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditing(null);
    setFieldErrors({});
    setGeneralError("");
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function readEnvelope(response) {
    return response.json().catch(() => null);
  }

  function failFromResponse(status, payload, fallback) {
    if (status === 401) {
      router.push(`/login?next=${encodeURIComponent("/dashboard/navigation")}`);
      return;
    }
    if (status === 403) {
      setGeneralError("You do not have permission to manage navigation.");
      return;
    }
    if (status === 404) {
      setGeneralError("That navigation item could not be found. It may have been deleted.");
      return;
    }
    if (status === 422 && payload?.errors) {
      setFieldErrors(payload.errors);
      setGeneralError(payload.message || "Please fix the highlighted fields.");
      return;
    }
    setGeneralError(payload?.message || fallback);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setGeneralError("");
    setNotice("");

    const body = {
      label: form.label.trim(),
      url: form.url.trim(),
      location: form.location,
      sort_order: Math.max(0, Number.parseInt(form.sort_order, 10) || 0),
      is_active: Boolean(form.is_active),
      open_in_new_tab: Boolean(form.open_in_new_tab),
    };

    try {
      const response = await fetch(
        editing ? `/api/admin/navigation/${editing.id}` : "/api/admin/navigation",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The navigation item could not be saved. Please try again.");
        return;
      }

      setNotice(editing ? "Navigation item updated successfully." : "Navigation item created successfully.");
      closeForm();
      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function moveItem(item, direction) {
    if (busy) return;

    const peers = items
      .filter((candidate) => candidate.location === item.location)
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
    const index = peers.findIndex((candidate) => candidate.id === item.id);
    const neighborIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || neighborIndex < 0 || neighborIndex >= peers.length) {
      return;
    }

    const neighbor = peers[neighborIndex];
    let nextOrder;
    if (direction === "up") {
      nextOrder = neighbor.sort_order >= item.sort_order ? item.sort_order - 1 : neighbor.sort_order;
    } else {
      nextOrder = neighbor.sort_order <= item.sort_order ? item.sort_order + 1 : neighbor.sort_order;
    }
    nextOrder = Math.max(0, nextOrder);

    setBusy(true);
    setGeneralError("");
    setNotice("");

    try {
      const response = await fetch(`/api/admin/navigation/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: item.label,
          url: item.url,
          location: item.location,
          sort_order: nextOrder,
          is_active: Boolean(item.is_active),
          open_in_new_tab: Boolean(item.open_in_new_tab),
        }),
      });
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The item could not be moved. Please try again.");
        return;
      }

      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function runDelete(item) {
    if (busy) return;
    setBusy(true);
    setGeneralError("");

    try {
      const response = await fetch(`/api/admin/navigation/${item.id}`, { method: "DELETE" });
      const payload = await readEnvelope(response);

      if (response.ok && payload?.success === false) {
        failFromResponse(response.status, payload, "The item could not be deleted. Please try again.");
        setDeleteTarget(null);
        return;
      }

      if (!response.ok) {
        failFromResponse(response.status, payload, "The item could not be deleted. Please try again.");
        setDeleteTarget(null);
        return;
      }

      setDeleteTarget(null);
      setNotice("Navigation item deleted successfully.");
      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again.");
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  const inputClass = (hasError) =>
    cn(
      "mt-2 w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors focus:border-copper",
      hasError ? "border-error" : "border-stone hover:border-navy/40",
    );

  const buttonClass =
    "inline-flex rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div>
      {notice ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      {generalError ? (
        <div role="alert" className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Action failed</p>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      {LOCATIONS.map((location) => {
        const locationItems = items
          .filter((item) => item.location === location.value)
          .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);

        return (
          <section
            key={location.value}
            aria-labelledby={`nav-${location.value}-heading`}
            className="mt-10 border border-stone bg-white/60 p-5 first:mt-0 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id={`nav-${location.value}-heading`} className="font-serif text-2xl text-navy">
                  {location.label} navigation
                </h2>
                <p className="mt-1 text-sm text-muted">
                  {locationItems.length === 0
                    ? "No items yet."
                    : `${locationItems.length} ${locationItems.length === 1 ? "item" : "items"} · only active items appear publicly`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreate(location.value)}
                className="rounded-[2px] bg-navy px-5 py-2.5 font-medium text-ivory transition-colors hover:bg-navy-light"
              >
                Add item
              </button>
            </div>

            {locationItems.length === 0 ? (
              <p className="mt-5 text-sm leading-relaxed text-muted">
                No {location.label.toLowerCase()} items yet. The public website falls back to its default links until you add some.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-stone/60 border-y border-stone/60">
                {locationItems.map((item, index) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-navy">{item.label}</span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                            item.is_active
                              ? "border-success/50 bg-success/10 text-success"
                              : "border-stone bg-stone/20 text-navy",
                          )}
                        >
                          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                          {item.is_active ? "Active" : "Inactive"}
                        </span>
                        {item.open_in_new_tab ? (
                          <span className="text-xs font-medium uppercase tracking-wide text-muted">New tab</span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted">{item.url}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy || index === 0}
                        onClick={() => moveItem(item, "up")}
                        aria-label={`Move ${item.label} up`}
                        className={buttonClass}
                      >
                        ↑ Up
                      </button>
                      <button
                        type="button"
                        disabled={busy || index === locationItems.length - 1}
                        onClick={() => moveItem(item, "down")}
                        aria-label={`Move ${item.label} down`}
                        className={buttonClass}
                      >
                        ↓ Down
                      </button>
                      <button type="button" disabled={busy} onClick={() => openEdit(item)} className={buttonClass}>
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDeleteTarget(item)}
                        className="inline-flex rounded-[2px] border border-error/60 px-3 py-1.5 text-sm font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      {formOpen ? (
        <section aria-labelledby="nav-form-heading" className="mt-8 border border-copper/50 bg-white p-6 sm:p-8">
          <h2 id="nav-form-heading" className="font-serif text-2xl text-navy">
            {editing ? "Edit navigation item" : "Create navigation item"}
          </h2>
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="nav-label" className="block text-sm font-medium text-navy">
                  Label
                </label>
                <input
                  id="nav-label"
                  type="text"
                  required
                  maxLength={255}
                  value={form.label}
                  onChange={(event) => updateField("label", event.target.value)}
                  aria-invalid={fieldErrors.label ? "true" : undefined}
                  aria-describedby={fieldErrors.label ? "nav-label-error" : undefined}
                  className={inputClass(Boolean(fieldErrors.label))}
                />
                {fieldErrors.label ? (
                  <p id="nav-label-error" className="mt-2 text-sm text-error">
                    {fieldErrors.label[0]}
                  </p>
                ) : null}
              </div>
              <div>
                <label htmlFor="nav-location" className="block text-sm font-medium text-navy">
                  Location
                </label>
                <select
                  id="nav-location"
                  value={form.location}
                  onChange={(event) => updateField("location", event.target.value)}
                  className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy focus:border-copper"
                >
                  {LOCATIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="nav-url" className="block text-sm font-medium text-navy">
                URL
              </label>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                A path on this website (for example <span className="font-mono text-navy">/about</span>) or a full{" "}
                <span className="font-mono text-navy">https://…</span> address. Unsafe schemes are rejected.
              </p>
              <input
                id="nav-url"
                type="text"
                required
                maxLength={2048}
                value={form.url}
                onChange={(event) => updateField("url", event.target.value)}
                aria-invalid={fieldErrors.url ? "true" : undefined}
                aria-describedby={fieldErrors.url ? "nav-url-error" : undefined}
                className={cn(inputClass(Boolean(fieldErrors.url)), "font-mono text-sm")}
              />
              {fieldErrors.url ? (
                <p id="nav-url-error" className="mt-2 text-sm text-error">
                  {fieldErrors.url[0]}
                </p>
              ) : null}
            </div>

            <div className="grid gap-6 sm:grid-cols-3">
              <div>
                <label htmlFor="nav-sort_order" className="block text-sm font-medium text-navy">
                  Display order
                </label>
                <input
                  id="nav-sort_order"
                  type="number"
                  min="0"
                  step="1"
                  value={form.sort_order}
                  onChange={(event) => updateField("sort_order", event.target.value)}
                  aria-invalid={fieldErrors.sort_order ? "true" : undefined}
                  aria-describedby={fieldErrors.sort_order ? "nav-sort_order-error" : undefined}
                  className={inputClass(Boolean(fieldErrors.sort_order))}
                />
                {fieldErrors.sort_order ? (
                  <p id="nav-sort_order-error" className="mt-2 text-sm text-error">
                    {fieldErrors.sort_order[0]}
                  </p>
                ) : null}
              </div>
              <label className="flex items-end gap-3 pb-1 text-sm font-medium text-navy">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(event) => updateField("is_active", event.target.checked)}
                  className="mb-2 h-4 w-4 shrink-0 accent-[#172b36]"
                />
                <span className="pb-1.5">
                  Active
                  <span className="block text-xs font-normal text-muted">Inactive items are hidden publicly.</span>
                </span>
              </label>
              <label className="flex items-end gap-3 pb-1 text-sm font-medium text-navy">
                <input
                  type="checkbox"
                  checked={Boolean(form.open_in_new_tab)}
                  onChange={(event) => updateField("open_in_new_tab", event.target.checked)}
                  className="mb-1 h-4 w-4 shrink-0 accent-[#172b36]"
                />
                <span className="pb-1.5">
                  Open in new tab
                  <span className="block text-xs font-normal text-muted">External links open safely with rel protection.</span>
                </span>
              </label>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={busy}
                className="rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Saving…" : editing ? "Save changes" : "Create item"}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={busy}
                className="rounded-[2px] border border-stone px-6 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          open
          title={`Delete “${deleteTarget.label}”?`}
          description="This removes the item from the website navigation. Other items are not affected. This cannot be undone."
          confirmLabel="Delete item"
          destructive
          busy={busy}
          onConfirm={() => runDelete(deleteTarget)}
          onCancel={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}
