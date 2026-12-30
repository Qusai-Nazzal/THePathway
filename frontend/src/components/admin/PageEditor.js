"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import { canArchive, canPublish, slugifyTitle } from "@/lib/admin/pages";
import ConfirmDialog from "./ConfirmDialog";
import RichTextEditor from "./RichTextEditor";
import StatusBadge from "./StatusBadge";

function emptyValues() {
  return {
    title: "",
    slug: "",
    excerpt: "",
    body: "",
    seo_title: "",
    seo_description: "",
  };
}

function valuesFromPage(page) {
  if (!page) {
    return emptyValues();
  }

  return {
    title: page.title ?? "",
    slug: page.slug ?? "",
    excerpt: page.excerpt ?? "",
    body: page.body ?? "",
    seo_title: page.seo_title ?? "",
    seo_description: page.seo_description ?? "",
  };
}

function toPayload(values) {
  return {
    title: values.title.trim(),
    slug: values.slug.trim(),
    excerpt: values.excerpt.trim() || null,
    body: values.body,
    seo_title: values.seo_title.trim() || null,
    seo_description: values.seo_description.trim() || null,
  };
}

async function readEnvelope(response) {
  return response.json().catch(() => null);
}

export default function PageEditor({ page = null, abilities = [] }) {
  const router = useRouter();
  const [values, setValues] = useState(() => valuesFromPage(page));
  const [baseline, setBaseline] = useState(() => JSON.stringify(valuesFromPage(page)));
  const [slugTouched, setSlugTouched] = useState(Boolean(page));
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [pendingHref, setPendingHref] = useState(null);
  const submittingRef = useRef(false);

  const isEdit = Boolean(page);
  const isAdminPublish = canPublish(abilities);
  const isAdminArchive = canArchive(abilities);

  const snapshot = useMemo(() => JSON.stringify(values), [values]);
  const isDirty = snapshot !== baseline && !notice.startsWith("Saved");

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

  // Browser-level unsaved-changes warning.
  const dirtyRef = useRef(isDirty);

  useEffect(() => {
    dirtyRef.current = isDirty;
  }, [isDirty]);

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // In-app navigation guard: intercept internal link clicks while dirty.
  useEffect(() => {
    function handleClick(event) {
      if (!dirtyRef.current || submittingRef.current) {
        return;
      }

      const anchor = event.target.closest?.("a[href]");
      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) {
        return;
      }

      const url = new URL(href, window.location.origin);
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }

      event.preventDefault();
      setPendingHref(href);
    }

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, []);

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
      setGeneralError("This page could not be found. It may have been deleted.");
      return false;
    }

    if (status === 422 && payload?.errors) {
      setFieldErrors(payload.errors);
      setGeneralError(payload.message || "Please fix the highlighted fields.");
      const first = Object.keys(payload.errors)[0];
      if (first) {
        document.getElementById(`page-${first}`)?.focus();
      }
      return false;
    }

    setGeneralError(payload?.message || fallback);
    return false;
  }

  async function persist() {
    const response = await fetch(isEdit ? `/api/admin/pages/${page.id}` : "/api/admin/pages", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(values)),
    });
    const payload = await readEnvelope(response);

    if (!response.ok || payload?.success === false) {
      failFromResponse(response.status, payload, "The page could not be saved. Please try again.");
      return null;
    }

    return payload.data;
  }

  async function handleSave(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting("save");
    setGeneralError("");
    setNotice("");

    try {
      const saved = await persist();

      if (!saved) {
        return;
      }

      if (!isEdit) {
        router.push("/dashboard/pages?created=1");
        router.refresh();
        return;
      }

      setBaseline(JSON.stringify(values));
      setNotice("Draft saved successfully.");
      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Your changes have not been saved — please try again.");
      setFieldErrors({});
    } finally {
      submittingRef.current = false;
      setSubmitting("");
    }
  }

  async function runConfirmedAction() {
    if (!confirmAction || submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(confirmAction);
    setGeneralError("");
    setNotice("");

    try {
      if (confirmAction === "publish") {
        if (isDirty) {
          const saved = await persist();
          if (!saved) {
            setConfirmAction(null);
            return;
          }
        }

        const response = await fetch(`/api/admin/pages/${page.id}/publish`, { method: "POST" });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The page could not be published.");
          setConfirmAction(null);
          return;
        }

        setBaseline(JSON.stringify(values));
        setConfirmAction(null);
        setNotice("Page published successfully.");
        router.refresh();
        return;
      }

      if (confirmAction === "archive") {
        const response = await fetch(`/api/admin/pages/${page.id}/archive`, { method: "POST" });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The page could not be archived.");
          setConfirmAction(null);
          return;
        }

        router.push("/dashboard/pages?notice=archived");
        router.refresh();
        return;
      }

      if (confirmAction === "delete") {
        const response = await fetch(`/api/admin/pages/${page.id}`, { method: "DELETE" });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The page could not be deleted.");
          setConfirmAction(null);
          return;
        }

        router.push("/dashboard/pages?notice=deleted");
        router.refresh();
        return;
      }
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again.");
      setConfirmAction(null);
    } finally {
      submittingRef.current = false;
      setSubmitting("");
    }
  }

  const busy = submitting !== "";

  const inputClass = (hasError) =>
    cn(
      "w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors focus:border-copper",
      hasError ? "border-error" : "border-stone hover:border-navy/40",
    );

  const confirmConfig = {
    publish: {
      title: "Publish this page?",
      description:
        "Publishing makes this page visible on the public website immediately. Make sure the content and slug are correct.",
      confirmLabel: "Publish page",
      destructive: false,
    },
    archive: {
      title: "Archive this page?",
      description:
        "Archiving hides this page from the public website. The content is kept and can be published again later.",
      confirmLabel: "Archive page",
      destructive: false,
    },
    delete: {
      title: "Delete this page?",
      description: "This permanently deletes the page. This action cannot be undone.",
      confirmLabel: "Delete page",
      destructive: true,
    },
  }[confirmAction];

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
            <Link href="/dashboard/pages" className="hover:text-navy hover:underline">
              Pages
            </Link>
            {" / "}
            {isEdit ? "Edit page" : "Create page"}
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-navy">
            {isEdit ? "Edit page" : "Create page"}
          </h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-muted">
            {isEdit
              ? "Update the content below. Saving keeps the current publication status unless you publish or archive explicitly."
              : "New pages are always saved as drafts first. An administrator can publish them when they are ready."}
          </p>
        </div>
        {isEdit ? (
          <div className="flex items-center gap-3">
            <StatusBadge status={page.status} />
            {isDirty ? (
              <span className="text-sm font-medium text-warning">Unsaved changes</span>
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

      <form onSubmit={handleSave} noValidate aria-busy={busy} className="mt-10">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <section aria-labelledby="content-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
              <h2 id="content-heading" className="font-serif text-2xl text-navy">
                Content
              </h2>

              <div className="mt-6">
                <label htmlFor="page-title" className="block text-sm font-medium text-navy">
                  Title
                </label>
                <input
                  id="page-title"
                  type="text"
                  required
                  maxLength={255}
                  value={values.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  aria-invalid={fieldErrors.title ? "true" : undefined}
                  aria-describedby={fieldErrors.title ? "page-title-error" : undefined}
                  className={cn(inputClass(fieldErrors.title), "font-serif text-xl")}
                />
                {fieldErrors.title ? (
                  <p id="page-title-error" className="mt-2 text-sm text-error">
                    {fieldErrors.title[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6">
                <label htmlFor="page-slug" className="block text-sm font-medium text-navy">
                  Slug
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  The web address of this page, for example{" "}
                  <span className="font-mono text-navy">/about</span>. Letters, numbers and hyphens only.
                </p>
                <input
                  id="page-slug"
                  type="text"
                  required
                  maxLength={255}
                  value={values.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updateField("slug", event.target.value);
                  }}
                  aria-invalid={fieldErrors.slug ? "true" : undefined}
                  aria-describedby={fieldErrors.slug ? "page-slug-error" : "page-slug-help"}
                  className={cn(inputClass(fieldErrors.slug), "mt-2 font-mono text-sm")}
                />
                {fieldErrors.slug ? (
                  <p id="page-slug-error" className="mt-2 text-sm text-error">
                    {fieldErrors.slug[0]}
                  </p>
                ) : (
                  <p id="page-slug-help" className="mt-2 text-sm text-muted">
                    {slugTouched
                      ? "Your custom slug will not be overwritten when the title changes."
                      : "Generated from the title until you edit it manually."}
                  </p>
                )}
              </div>

              <div className="mt-6">
                <label htmlFor="page-excerpt" className="block text-sm font-medium text-navy">
                  Excerpt
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  A short introduction shown above the content on the public website.
                </p>
                <textarea
                  id="page-excerpt"
                  rows={3}
                  maxLength={1000}
                  value={values.excerpt}
                  onChange={(event) => updateField("excerpt", event.target.value)}
                  aria-invalid={fieldErrors.excerpt ? "true" : undefined}
                  aria-describedby={fieldErrors.excerpt ? "page-excerpt-error" : undefined}
                  className={cn(inputClass(fieldErrors.excerpt), "mt-2")}
                />
                <p className="mt-1 text-right text-xs text-muted">{values.excerpt.length} / 1000</p>
                {fieldErrors.excerpt ? (
                  <p id="page-excerpt-error" className="mt-1 text-sm text-error">
                    {fieldErrors.excerpt[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6">
                <span id="page-body-label" className="block text-sm font-medium text-navy">
                  Body content
                </span>
                <div className="mt-2">
                  <RichTextEditor
                    id="page-body"
                    label="Page content"
                    value={values.body}
                    onChange={(value) => updateField("body", value)}
                    error={fieldErrors.body?.[0]}
                    describedBy={fieldErrors.body ? "page-body-error" : undefined}
                  />
                </div>
                {fieldErrors.body ? (
                  <p id="page-body-error" className="mt-2 text-sm text-error">
                    {fieldErrors.body[0]}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    Use the toolbar for headings, emphasis, lists, quotes and links — or switch to HTML source.
                  </p>
                )}
              </div>
            </section>

            <section aria-labelledby="seo-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
              <h2 id="seo-heading" className="font-serif text-2xl text-navy">
                Search engine settings
              </h2>
              <p className="mt-2 leading-relaxed text-muted">
                Optional. When left blank, the public website falls back to the page title and excerpt.
              </p>

              <div className="mt-6">
                <label htmlFor="page-seo_title" className="block text-sm font-medium text-navy">
                  SEO title
                </label>
                <input
                  id="page-seo_title"
                  type="text"
                  maxLength={255}
                  value={values.seo_title}
                  onChange={(event) => updateField("seo_title", event.target.value)}
                  aria-invalid={fieldErrors.seo_title ? "true" : undefined}
                  aria-describedby={fieldErrors.seo_title ? "page-seo_title-error" : "page-seo_title-count"}
                  className={cn(inputClass(fieldErrors.seo_title), "mt-2")}
                />
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  {fieldErrors.seo_title ? (
                    <p id="page-seo_title-error" className="text-sm text-error">
                      {fieldErrors.seo_title[0]}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p id="page-seo_title-count" className="text-xs text-muted">
                    {values.seo_title.length} characters · around 60 is a useful guide
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <label htmlFor="page-seo_description" className="block text-sm font-medium text-navy">
                  SEO description
                </label>
                <textarea
                  id="page-seo_description"
                  rows={3}
                  maxLength={1000}
                  value={values.seo_description}
                  onChange={(event) => updateField("seo_description", event.target.value)}
                  aria-invalid={fieldErrors.seo_description ? "true" : undefined}
                  aria-describedby={fieldErrors.seo_description ? "page-seo_description-error" : "page-seo_description-count"}
                  className={cn(inputClass(fieldErrors.seo_description), "mt-2")}
                />
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  {fieldErrors.seo_description ? (
                    <p id="page-seo_description-error" className="text-sm text-error">
                      {fieldErrors.seo_description[0]}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p id="page-seo_description-count" className="text-xs text-muted">
                    {values.seo_description.length} characters · around 160 is a useful guide
                  </p>
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <section
              aria-labelledby="publishing-heading"
              className="border border-stone bg-white/60 p-6"
            >
              <h2 id="publishing-heading" className="font-serif text-xl text-navy">
                Publishing
              </h2>

              {isEdit ? (
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Status</dt>
                    <dd>
                      <StatusBadge status={page.status} />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Published</dt>
                    <dd className="font-medium text-navy">
                      {page.published_at ? formatDate(page.published_at) : "Not published"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Last updated</dt>
                    <dd className="font-medium text-navy">{formatDate(page.updated_at)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  New pages start as <StatusBadge status="draft" /> and are not visible on the public
                  website until an administrator publishes them.
                </p>
              )}

              <div className="mt-6 space-y-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-[2px] bg-navy px-5 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting === "save" ? "Saving…" : isEdit ? "Save draft changes" : "Save as draft"}
                </button>

                {isEdit && isAdminPublish && page.status !== "published" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction("publish")}
                    className="w-full rounded-[2px] bg-copper px-5 py-3 font-medium text-ivory transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Publish page
                  </button>
                ) : null}

                {isEdit && isAdminArchive && page.status === "published" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction("archive")}
                    className="w-full rounded-[2px] border border-navy/30 px-5 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Archive page
                  </button>
                ) : null}

                <Link
                  href="/dashboard/pages"
                  onClick={(event) => {
                    if (isDirty) {
                      event.preventDefault();
                      setPendingHref("/dashboard/pages");
                    }
                  }}
                  className="inline-flex w-full items-center justify-center rounded-[2px] border border-stone px-5 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
                >
                  Cancel
                </Link>
              </div>

              {!isAdminPublish && isEdit ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  Publishing and archiving pages is available to administrators.
                </p>
              ) : null}
            </section>

            {isEdit ? (
              <section aria-labelledby="danger-heading" className="border border-error/40 bg-error/5 p-6">
                <h2 id="danger-heading" className="font-serif text-xl text-navy">
                  Danger zone
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Deleting permanently removes this page. This cannot be undone.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmAction("delete")}
                  className="mt-4 w-full rounded-[2px] border border-error px-5 py-3 font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Delete page
                </button>
              </section>
            ) : null}
          </aside>
        </div>
      </form>

      {confirmConfig ? (
        <ConfirmDialog
          open
          title={confirmConfig.title}
          description={confirmConfig.description}
          confirmLabel={confirmConfig.confirmLabel}
          destructive={confirmConfig.destructive}
          busy={busy}
          onConfirm={runConfirmedAction}
          onCancel={() => setConfirmAction(null)}
        />
      ) : null}

      <ConfirmDialog
        open={pendingHref !== null}
        title="Discard changes?"
        description="You have unsaved changes. Leaving this page will discard them."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        destructive
        busy={false}
        onConfirm={() => {
          const href = pendingHref;
          setPendingHref(null);
          setBaseline(snapshot);
          dirtyRef.current = false;
          if (href) {
            router.push(href);
          }
        }}
        onCancel={() => setPendingHref(null)}
      />
    </div>
  );
}
