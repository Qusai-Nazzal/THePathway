"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import { slugifyTitle } from "@/lib/admin/pages";
import ConfirmDialog from "./ConfirmDialog";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";

function emptyValues() {
  return { name: "", slug: "", description: "" };
}

function valuesFromCategory(category) {
  if (!category) {
    return emptyValues();
  }

  return {
    name: category.name ?? "",
    slug: category.slug ?? "",
    description: category.description ?? "",
  };
}

export default function CategoryEditor({ category = null }) {
  const router = useRouter();
  const [values, setValues] = useState(() => valuesFromCategory(category));
  const [baseline, setBaseline] = useState(() => JSON.stringify(valuesFromCategory(category)));
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const submittingRef = useRef(false);

  const isEdit = Boolean(category);

  const snapshot = useMemo(() => JSON.stringify(values), [values]);
  const isDirty = snapshot !== baseline;
  const { pendingHref, requestLeave, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard(isDirty);

  function updateField(field, value) {
    setValues((current) => {
      const next = { ...current, [field]: value };

      if (field === "name" && !slugTouched) {
        next.slug = slugifyTitle(value);
      }

      return next;
    });

    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }));
    }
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
      setGeneralError("This category could not be found. It may have been deleted.");
      return false;
    }

    if (status === 422 && payload?.errors) {
      setFieldErrors(payload.errors);
      setGeneralError(payload.message || "Please fix the highlighted fields.");
      const first = Object.keys(payload.errors)[0];
      if (first) {
        document.getElementById(`category-${first}`)?.focus();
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
        isEdit ? `/api/admin/categories/${category.id}` : "/api/admin/categories",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: values.name.trim(),
            slug: values.slug.trim(),
            description: values.description.trim() || null,
          }),
        },
      );
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The category could not be saved. Please try again.");
        return;
      }

      if (!isEdit) {
        router.push("/dashboard/categories?created=1");
        router.refresh();
        return;
      }

      setBaseline(JSON.stringify(values));
      setNotice("Category saved successfully.");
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
      const response = await fetch(`/api/admin/categories/${category.id}`, { method: "DELETE" });
      const payload = await readEnvelope(response);

      if (!response.ok || payload?.success === false) {
        failFromResponse(response.status, payload, "The category could not be deleted.");
        setDeleteOpen(false);
        return;
      }

      setDeleteOpen(false);
      router.push("/dashboard/categories?notice=deleted");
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

  const deleteDescription = (() => {
    const parts = [];
    if ((category?.posts_count ?? 0) > 0) {
      parts.push(
        `${category.posts_count} ${category.posts_count === 1 ? "article is" : "articles are"} currently assigned to this category. Deleting it removes only the assignment — the articles themselves are kept.`,
      );
    }
    if ((category?.services_count ?? 0) > 0) {
      parts.push(
        `${category.services_count} ${category.services_count === 1 ? "service is" : "services are"} also assigned and will lose this category too.`,
      );
    }
    if (parts.length === 0) {
      parts.push("No articles or services are assigned to this category.");
    }
    parts.push("This cannot be undone.");
    return parts.join(" ");
  })();

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
            <Link href="/dashboard/categories" className="hover:text-navy hover:underline">
              Categories
            </Link>
            {" / "}
            {isEdit ? "Edit category" : "Create category"}
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-navy">
            {isEdit ? "Edit category" : "Create category"}
          </h1>
          <p className="mt-2 leading-relaxed text-muted">
            Categories organise Insights articles. An article can belong to several categories.
          </p>
        </div>
        {isDirty ? <span className="text-sm font-medium text-warning">Unsaved changes</span> : null}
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
        <section aria-labelledby="category-details-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
          <h2 id="category-details-heading" className="font-serif text-2xl text-navy">
            Details
          </h2>

          {isEdit ? (
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted">
              <div>
                <dt className="inline font-medium">Articles: </dt>
                <dd className="inline text-navy">{category.posts_count ?? 0}</dd>
              </div>
              <div>
                <dt className="inline font-medium">Last updated: </dt>
                <dd className="inline text-navy">{formatDate(category.updated_at)}</dd>
              </div>
            </dl>
          ) : null}

          <div className="mt-6">
            <label htmlFor="category-name" className="block text-sm font-medium text-navy">
              Name
            </label>
            <input
              id="category-name"
              type="text"
              required
              maxLength={255}
              value={values.name}
              onChange={(event) => updateField("name", event.target.value)}
              aria-invalid={fieldErrors.name ? "true" : undefined}
              aria-describedby={fieldErrors.name ? "category-name-error" : undefined}
              className={cn(inputClass(fieldErrors.name), "font-serif text-xl")}
            />
            {fieldErrors.name ? (
              <p id="category-name-error" className="mt-2 text-sm text-error">
                {fieldErrors.name[0]}
              </p>
            ) : null}
          </div>

          <div className="mt-6">
            <label htmlFor="category-slug" className="block text-sm font-medium text-navy">
              Slug
            </label>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Used to filter articles, for example{" "}
              <span className="font-mono text-navy">/insights?category=careers</span>. Letters, numbers and hyphens only.
            </p>
            <input
              id="category-slug"
              type="text"
              required
              maxLength={255}
              value={values.slug}
              onChange={(event) => {
                setSlugTouched(true);
                updateField("slug", event.target.value);
              }}
              aria-invalid={fieldErrors.slug ? "true" : undefined}
              aria-describedby={fieldErrors.slug ? "category-slug-error" : "category-slug-help"}
              className={cn(inputClass(fieldErrors.slug), "mt-2 font-mono text-sm")}
            />
            {fieldErrors.slug ? (
              <p id="category-slug-error" className="mt-2 text-sm text-error">
                {fieldErrors.slug[0]}
              </p>
            ) : (
              <p id="category-slug-help" className="mt-2 text-sm text-muted">
                {slugTouched
                  ? "Your custom slug will not be overwritten when the name changes."
                  : "Generated from the name until you edit it manually."}
              </p>
            )}
          </div>

          <div className="mt-6">
            <label htmlFor="category-description" className="block text-sm font-medium text-navy">
              Description
            </label>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Optional. A short note explaining what belongs in this category.
            </p>
            <textarea
              id="category-description"
              rows={4}
              maxLength={5000}
              value={values.description}
              onChange={(event) => updateField("description", event.target.value)}
              aria-invalid={fieldErrors.description ? "true" : undefined}
              aria-describedby={fieldErrors.description ? "category-description-error" : "category-description-count"}
              className={cn(inputClass(fieldErrors.description), "mt-2")}
            />
            <div className="mt-1 flex items-baseline justify-between gap-4">
              {fieldErrors.description ? (
                <p id="category-description-error" className="text-sm text-error">
                  {fieldErrors.description[0]}
                </p>
              ) : (
                <span />
              )}
              <p id="category-description-count" className="text-xs text-muted">
                {values.description.length} / 5000
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Saving…" : isEdit ? "Save changes" : "Create category"}
            </button>
            <Link
              href="/dashboard/categories"
              onClick={(event) => {
                if (requestLeave("/dashboard/categories")) {
                  event.preventDefault();
                }
              }}
              className="inline-flex items-center justify-center rounded-[2px] border border-stone px-6 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
            >
              Cancel
            </Link>
          </div>
        </section>
      </form>

      {isEdit ? (
        <section aria-labelledby="danger-heading" className="mt-8 border border-error/40 bg-error/5 p-6">
          <h2 id="danger-heading" className="font-serif text-xl text-navy">
            Danger zone
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Deleting permanently removes this category. Articles assigned to it are kept — they simply lose this category.
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={() => setDeleteOpen(true)}
            className="mt-4 rounded-[2px] border border-error px-5 py-3 font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:cursor-not-allowed disabled:opacity-60"
          >
            Delete category
          </button>
        </section>
      ) : null}

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete “${category?.name ?? "this category"}”?`}
        description={deleteDescription}
        confirmLabel="Delete category"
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
