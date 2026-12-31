"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import { slugifyTitle } from "@/lib/admin/pages";
import { publicServiceHref } from "@/lib/admin/services";
import CategorySelector from "./CategorySelector";
import ConfirmDialog from "./ConfirmDialog";
import RichTextEditor from "./RichTextEditor";
import VisibilityBadge from "./VisibilityBadge";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";

function emptyValues() {
  return {
    title: "",
    slug: "",
    excerpt: "",
    body: "",
    seo_title: "",
    seo_description: "",
    is_visible: true,
    sort_order: "0",
    category_ids: [],
  };
}

function valuesFromService(service) {
  if (!service) {
    return emptyValues();
  }

  return {
    title: service.title ?? "",
    slug: service.slug ?? "",
    excerpt: service.excerpt ?? "",
    body: service.body ?? "",
    seo_title: service.seo_title ?? "",
    seo_description: service.seo_description ?? "",
    is_visible: Boolean(service.is_visible),
    sort_order: String(service.sort_order ?? 0),
    category_ids: Array.isArray(service.categories)
      ? service.categories.map((category) => category.id)
      : [],
  };
}

function toPayload(values, service) {
  const payload = {
    title: values.title.trim(),
    slug: values.slug.trim(),
    excerpt: values.excerpt.trim() || null,
    body: values.body,
    seo_title: values.seo_title.trim() || null,
    seo_description: values.seo_description.trim() || null,
    is_visible: Boolean(values.is_visible),
    sort_order: Math.max(0, Number.parseInt(values.sort_order, 10) || 0),
    category_ids: values.category_ids,
  };

  if (service?.featured_image_id) {
    payload.featured_image_id = service.featured_image_id;
  }

  return payload;
}

function categoryErrorMessage(errors) {
  const messages = [
    ...(errors.category_ids ?? []),
    ...Object.entries(errors)
      .filter(([key]) => key.startsWith("category_ids."))
      .flatMap(([, value]) => value),
  ];

  return messages[0] ?? null;
}

export default function ServiceEditor({ service = null, categories = [] }) {
  const router = useRouter();
  const [values, setValues] = useState(() => valuesFromService(service));
  const [baseline, setBaseline] = useState(() => JSON.stringify(valuesFromService(service)));
  const [slugTouched, setSlugTouched] = useState(Boolean(service));
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const submittingRef = useRef(false);

  const isEdit = Boolean(service);
  const publicHref = publicServiceHref(service);

  const snapshot = useMemo(() => JSON.stringify(values), [values]);
  const isDirty = snapshot !== baseline;
  const { pendingHref, requestLeave, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard(isDirty);

  const categoryError = categoryErrorMessage(fieldErrors);

  function updateField(field, value) {
    setValues((current) => {
      const next = { ...current, [field]: value };

      if (field === "title" && !slugTouched) {
        next.slug = slugifyTitle(value);
      }

      return next;
    });

    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  function handleVisibilityToggle(checked) {
    if (!checked && isEdit && service.is_visible) {
      setHideConfirmOpen(true);
      return;
    }
    updateField("is_visible", checked);
  }

  function toggleCategory(id) {
    setValues((current) => {
      const selected = current.category_ids.includes(id);
      return {
        ...current,
        category_ids: selected
          ? current.category_ids.filter((item) => item !== id)
          : [...current.category_ids, id],
      };
    });
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.category_ids;
      Object.keys(next)
        .filter((key) => key.startsWith("category_ids."))
        .forEach((key) => delete next[key]);
      return next;
    });
  }

  async function readEnvelope(response) {
    return response.json().catch(() => null);
  }

  function failFromResponse(status, payload, fallback) {
    if (status === 401) {
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return false;
    }

    if (status === 403) {
      setGeneralError("You do not have permission to perform this action.");
      return false;
    }

    if (status === 404) {
      setGeneralError("This service could not be found. It may have been deleted.");
      return false;
    }

    if (status === 422 && payload?.errors) {
      setFieldErrors(payload.errors);
      setGeneralError(payload.message || "Please fix the highlighted fields.");
      const first = Object.keys(payload.errors)[0];
      if (first && !first.startsWith("category_ids")) {
        document.getElementById(`service-${first}`)?.focus();
      }
      return false;
    }

    setGeneralError(payload?.message || fallback);
    return false;
  }

  async function handleSave(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setGeneralError("");
    setNotice("");

    try {
      const response = await fetch(
        isEdit ? `/api/admin/services/${service.id}` : "/api/admin/services",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toPayload(values, service)),
        },
      );
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The service could not be saved. Please try again.");
        return;
      }

      if (!isEdit) {
        router.push("/dashboard/services?created=1");
        router.refresh();
        return;
      }

      setBaseline(JSON.stringify(values));
      setNotice(
        payload.data?.is_visible === false
          ? "Service saved. It is now hidden from the public website."
          : "Service saved successfully.",
      );
      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Your changes have not been saved — please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  async function runDelete() {
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setGeneralError("");

    try {
      const response = await fetch(`/api/admin/services/${service.id}`, { method: "DELETE" });
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The service could not be deleted.");
        setDeleteOpen(false);
        return;
      }

      setDeleteOpen(false);
      router.push("/dashboard/services?notice=deleted");
      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again.");
      setDeleteOpen(false);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const inputClass = (hasError) =>
    cn(
      "w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors focus:border-copper",
      hasError ? "border-error" : "border-stone hover:border-navy/40",
    );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
            <Link href="/dashboard/services" className="hover:text-navy hover:underline">
              Services
            </Link>
            {" / "}
            {isEdit ? "Edit service" : "Create service"}
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-navy">
            {isEdit ? "Edit service" : "Create service"}
          </h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-muted">
            {isEdit
              ? "Update the service below. Visibility changes take effect as soon as you save."
              : "New services appear on the public website straight away unless you leave visibility off."}
          </p>
        </div>
        {isEdit ? (
          <div className="flex flex-wrap items-center gap-3">
            <VisibilityBadge isVisible={service.is_visible} />
            {isDirty ? <span className="text-sm font-medium text-warning">Unsaved changes</span> : null}
            {publicHref ? (
              <a
                href={publicHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-[2px] border border-stone px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
              >
                View live
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      {notice ? (
        <div role="status" className="mt-8 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      {generalError ? (
        <div role="alert" className="mt-8 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <h2 className="font-medium text-navy">Could not save</h2>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      <form onSubmit={handleSave} noValidate aria-busy={submitting} className="mt-10">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <section aria-labelledby="service-content-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
              <h2 id="service-content-heading" className="font-serif text-2xl text-navy">
                Service
              </h2>

              <div className="mt-6">
                <label htmlFor="service-title" className="block text-sm font-medium text-navy">
                  Title
                </label>
                <input
                  id="service-title"
                  type="text"
                  required
                  maxLength={255}
                  value={values.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  aria-invalid={fieldErrors.title ? "true" : undefined}
                  aria-describedby={fieldErrors.title ? "service-title-error" : undefined}
                  className={cn(inputClass(fieldErrors.title), "font-serif text-xl")}
                />
                {fieldErrors.title ? (
                  <p id="service-title-error" className="mt-2 text-sm text-error">
                    {fieldErrors.title[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6">
                <label htmlFor="service-slug" className="block text-sm font-medium text-navy">
                  Slug
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  The web address of this service, for example{" "}
                  <span className="font-mono text-navy">/services/career-coaching</span>. Letters, numbers and hyphens only.
                </p>
                <input
                  id="service-slug"
                  type="text"
                  required
                  maxLength={255}
                  value={values.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updateField("slug", event.target.value);
                  }}
                  aria-invalid={fieldErrors.slug ? "true" : undefined}
                  aria-describedby={fieldErrors.slug ? "service-slug-error" : "service-slug-help"}
                  className={cn(inputClass(fieldErrors.slug), "mt-2 font-mono text-sm")}
                />
                {fieldErrors.slug ? (
                  <p id="service-slug-error" className="mt-2 text-sm text-error">
                    {fieldErrors.slug[0]}
                  </p>
                ) : (
                  <p id="service-slug-help" className="mt-2 text-sm text-muted">
                    {slugTouched
                      ? "Your custom slug will not be overwritten when the title changes."
                      : "Generated from the title until you edit it manually."}
                  </p>
                )}
              </div>

              <div className="mt-6">
                <label htmlFor="service-excerpt" className="block text-sm font-medium text-navy">
                  Short description
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  A short summary shown in the public services listing.
                </p>
                <textarea
                  id="service-excerpt"
                  rows={3}
                  maxLength={1000}
                  value={values.excerpt}
                  onChange={(event) => updateField("excerpt", event.target.value)}
                  aria-invalid={fieldErrors.excerpt ? "true" : undefined}
                  aria-describedby={fieldErrors.excerpt ? "service-excerpt-error" : undefined}
                  className={cn(inputClass(fieldErrors.excerpt), "mt-2")}
                />
                <p className="mt-1 text-right text-xs text-muted">{values.excerpt.length} / 1000</p>
                {fieldErrors.excerpt ? (
                  <p id="service-excerpt-error" className="mt-1 text-sm text-error">
                    {fieldErrors.excerpt[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6">
                <span id="service-body-label" className="block text-sm font-medium text-navy">
                  Full description
                </span>
                <div className="mt-2">
                  <RichTextEditor
                    id="service-body"
                    label="Full description"
                    value={values.body}
                    onChange={(value) => updateField("body", value)}
                    error={fieldErrors.body?.[0]}
                    describedBy={fieldErrors.body ? "service-body-error" : undefined}
                  />
                </div>
                {fieldErrors.body ? (
                  <p id="service-body-error" className="mt-2 text-sm text-error">
                    {fieldErrors.body[0]}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    Use the toolbar for headings, emphasis, lists, quotes and links — or switch to HTML source.
                  </p>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <section aria-labelledby="visibility-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="visibility-heading" className="font-serif text-xl text-navy">
                Visibility
              </h2>

              {isEdit ? (
                <div className="mt-4 flex items-center justify-between gap-4 text-sm">
                  <span className="text-muted">Currently</span>
                  <VisibilityBadge isVisible={service.is_visible} />
                </div>
              ) : null}

              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-[2px] border border-stone bg-white px-4 py-3 text-sm text-navy transition-colors hover:border-copper/60">
                <input
                  type="checkbox"
                  checked={Boolean(values.is_visible)}
                  onChange={(event) => handleVisibilityToggle(event.target.checked)}
                  aria-describedby="service-visibility-help"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#172b36]"
                />
                <span>
                  <span className="block font-medium">Visible on the public website</span>
                  <span id="service-visibility-help" className="mt-0.5 block leading-relaxed text-muted">
                    {values.is_visible
                      ? "This service appears in the public services listing."
                      : "This service is hidden from the public website."}
                  </span>
                </span>
              </label>

              <div className="mt-4">
                <label htmlFor="service-sort_order" className="block text-sm font-medium text-navy">
                  Display order
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  Lower numbers appear first in the public listing.
                </p>
                <input
                  id="service-sort_order"
                  type="number"
                  min="0"
                  step="1"
                  value={values.sort_order}
                  onChange={(event) => updateField("sort_order", event.target.value)}
                  aria-invalid={fieldErrors.sort_order ? "true" : undefined}
                  aria-describedby={fieldErrors.sort_order ? "service-sort_order-error" : undefined}
                  className={cn(inputClass(fieldErrors.sort_order), "mt-2")}
                />
                {fieldErrors.sort_order ? (
                  <p id="service-sort_order-error" className="mt-2 text-sm text-error">
                    {fieldErrors.sort_order[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6 space-y-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-[2px] bg-navy px-5 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Saving…" : isEdit ? "Save changes" : "Create service"}
                </button>
                <Link
                  href="/dashboard/services"
                  onClick={(event) => {
                    if (requestLeave("/dashboard/services")) {
                      event.preventDefault();
                    }
                  }}
                  className="inline-flex w-full items-center justify-center rounded-[2px] border border-stone px-5 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
                >
                  Cancel
                </Link>
              </div>

              {isEdit ? (
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  Last updated {formatDate(service.updated_at)}.
                </p>
              ) : null}
            </section>

            <section aria-labelledby="categories-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="categories-heading" className="font-serif text-xl text-navy">
                Categories
              </h2>
              <div className="mt-3">
                <CategorySelector
                  categories={categories}
                  selectedIds={values.category_ids}
                  onToggle={toggleCategory}
                  error={categoryError}
                  errorId="service-categories-error"
                />
              </div>
            </section>

            <section aria-labelledby="featured-image-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="featured-image-heading" className="font-serif text-xl text-navy">
                Featured image
              </h2>
              {service?.featured_image?.url ? (
                <div className="mt-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={service.featured_image.url}
                    alt={service.featured_image.alt_text || "Current featured image"}
                    className="aspect-[16/10] w-full rounded-[2px] border border-stone object-cover"
                  />
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    The current image is preserved when you save.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-muted">No featured image set.</p>
              )}
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Choosing a featured image will be available with Media Management.
              </p>
            </section>

            <section aria-labelledby="seo-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="seo-heading" className="font-serif text-xl text-navy">
                Search engine settings
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Optional. When left blank, the public pages fall back to the service title and short description.
              </p>

              <div className="mt-4">
                <label htmlFor="service-seo_title" className="block text-sm font-medium text-navy">
                  SEO title
                </label>
                <input
                  id="service-seo_title"
                  type="text"
                  maxLength={255}
                  value={values.seo_title}
                  onChange={(event) => updateField("seo_title", event.target.value)}
                  aria-invalid={fieldErrors.seo_title ? "true" : undefined}
                  aria-describedby={fieldErrors.seo_title ? "service-seo_title-error" : "service-seo_title-count"}
                  className={cn(inputClass(fieldErrors.seo_title), "mt-2")}
                />
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  {fieldErrors.seo_title ? (
                    <p id="service-seo_title-error" className="text-sm text-error">
                      {fieldErrors.seo_title[0]}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p id="service-seo_title-count" className="text-xs text-muted">
                    {values.seo_title.length} characters · around 60 is a useful guide
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="service-seo_description" className="block text-sm font-medium text-navy">
                  SEO description
                </label>
                <textarea
                  id="service-seo_description"
                  rows={3}
                  maxLength={1000}
                  value={values.seo_description}
                  onChange={(event) => updateField("seo_description", event.target.value)}
                  aria-invalid={fieldErrors.seo_description ? "true" : undefined}
                  aria-describedby={
                    fieldErrors.seo_description ? "service-seo_description-error" : "service-seo_description-count"
                  }
                  className={cn(inputClass(fieldErrors.seo_description), "mt-2")}
                />
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  {fieldErrors.seo_description ? (
                    <p id="service-seo_description-error" className="text-sm text-error">
                      {fieldErrors.seo_description[0]}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p id="service-seo_description-count" className="text-xs text-muted">
                    {values.seo_description.length} characters · around 160 is a useful guide
                  </p>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </form>

      {isEdit ? (
        <section aria-labelledby="danger-heading" className="mt-10 border border-error/40 bg-error/5 p-6">
          <h2 id="danger-heading" className="font-serif text-xl text-navy">
            Danger zone
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Deleting permanently removes this service from the website. This cannot be undone.
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={() => setDeleteOpen(true)}
            className="mt-4 rounded-[2px] border border-error px-5 py-3 font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:cursor-not-allowed disabled:opacity-60"
          >
            Delete service
          </button>
        </section>
      ) : null}

      <ConfirmDialog
        open={hideConfirmOpen}
        title="Hide this service?"
        description="Hiding removes this service from the public website as soon as you save. Its content is kept and it can be shown again at any time."
        confirmLabel="Hide on save"
        cancelLabel="Keep visible"
        busy={false}
        onConfirm={() => {
          setHideConfirmOpen(false);
          updateField("is_visible", false);
        }}
        onCancel={() => setHideConfirmOpen(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete “${service?.title ?? "this service"}”?`}
        description="This permanently deletes the service, including its category assignments. This cannot be undone."
        confirmLabel="Delete service"
        destructive
        busy={submitting}
        onConfirm={runDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <ConfirmDialog
        open={pendingHref !== null}
        title="Discard changes?"
        description="You have unsaved changes. Leaving this page will discard them."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        destructive
        busy={false}
        onConfirm={() => {
          const href = confirmLeave();
          setBaseline(snapshot);
          if (href) {
            router.push(href);
          }
        }}
        onCancel={cancelLeave}
      />
    </div>
  );
}
