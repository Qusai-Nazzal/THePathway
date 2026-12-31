"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn, formatDate } from "@/lib/utils";
import { canArchive, canPublish, slugifyTitle } from "@/lib/admin/pages";
import { publicPostHref } from "@/lib/admin/posts";
import ConfirmDialog from "./ConfirmDialog";
import RichTextEditor from "./RichTextEditor";
import StatusBadge from "./StatusBadge";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";

function emptyValues() {
  return {
    title: "",
    slug: "",
    excerpt: "",
    body: "",
    seo_title: "",
    seo_description: "",
    category_ids: [],
  };
}

function valuesFromPost(post) {
  if (!post) {
    return emptyValues();
  }

  return {
    title: post.title ?? "",
    slug: post.slug ?? "",
    excerpt: post.excerpt ?? "",
    body: post.body ?? "",
    seo_title: post.seo_title ?? "",
    seo_description: post.seo_description ?? "",
    category_ids: Array.isArray(post.categories)
      ? post.categories.map((category) => category.id)
      : [],
  };
}

function toPayload(values, post) {
  const payload = {
    title: values.title.trim(),
    slug: values.slug.trim(),
    excerpt: values.excerpt.trim() || null,
    body: values.body,
    seo_title: values.seo_title.trim() || null,
    seo_description: values.seo_description.trim() || null,
    category_ids: values.category_ids,
  };

  // Preserve any existing featured image. Selection arrives with the Media
  // module (later phase); we never invent or drop a reference here.
  if (post?.featured_image_id) {
    payload.featured_image_id = post.featured_image_id;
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

export default function PostEditor({ post = null, categories = [], abilities = [] }) {
  const router = useRouter();
  const [values, setValues] = useState(() => valuesFromPost(post));
  const [baseline, setBaseline] = useState(() => JSON.stringify(valuesFromPost(post)));
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const submittingRef = useRef(false);

  const isEdit = Boolean(post);
  const isAdminPublish = canPublish(abilities);
  const isAdminArchive = canArchive(abilities);
  const publicHref = publicPostHref(post);

  const snapshot = useMemo(() => JSON.stringify(values), [values]);
  const isDirty = snapshot !== baseline;
  const { pendingHref, requestLeave, confirmLeave, cancelLeave } =
    useUnsavedChangesGuard(isDirty);

  const knownCategoryIds = useMemo(
    () => new Set(categories.map((category) => category.id)),
    [categories],
  );
  const unavailableSelected = values.category_ids.filter(
    (id) => !knownCategoryIds.has(id),
  );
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
      setGeneralError("This article could not be found. It may have been deleted.");
      return false;
    }

    if (status === 422 && payload?.errors) {
      setFieldErrors(payload.errors);
      setGeneralError(payload.message || "Please fix the highlighted fields.");
      const first = Object.keys(payload.errors)[0];
      if (first && !first.startsWith("category_ids")) {
        document.getElementById(`post-${first}`)?.focus();
      }
      return false;
    }

    setGeneralError(payload?.message || fallback);
    return false;
  }

  async function readEnvelope(response) {
    return response.json().catch(() => null);
  }

  async function persist() {
    const response = await fetch(isEdit ? `/api/admin/posts/${post.id}` : "/api/admin/posts", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toPayload(values, post)),
    });
    const payload = await readEnvelope(response);

    if (!response.ok || payload?.success === false) {
      failFromResponse(response.status, payload, "The article could not be saved. Please try again.");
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
        router.push("/dashboard/posts?created=1");
        router.refresh();
        return;
      }

      setBaseline(JSON.stringify(values));
      setNotice("Draft saved successfully.");
      router.refresh();
    } catch {
      setGeneralError("The Pathway service is unavailable. Your changes have not been saved — please try again.");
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

        const response = await fetch(`/api/admin/posts/${post.id}/publish`, { method: "POST" });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The article could not be published.");
          setConfirmAction(null);
          return;
        }

        setBaseline(JSON.stringify(values));
        setConfirmAction(null);
        setNotice("Article published successfully.");
        router.refresh();
        return;
      }

      if (confirmAction === "archive") {
        const response = await fetch(`/api/admin/posts/${post.id}/archive`, { method: "POST" });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The article could not be archived.");
          setConfirmAction(null);
          return;
        }

        router.push("/dashboard/posts?notice=archived");
        router.refresh();
        return;
      }

      if (confirmAction === "delete") {
        const response = await fetch(`/api/admin/posts/${post.id}`, { method: "DELETE" });
        const payload = await readEnvelope(response);

        if (!response.ok || payload?.success === false) {
          failFromResponse(response.status, payload, "The article could not be deleted.");
          setConfirmAction(null);
          return;
        }

        router.push("/dashboard/posts?notice=deleted");
        router.refresh();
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
      title: "Publish this article?",
      description:
        "Publishing makes this article visible in the public Insights section immediately. Make sure the content, slug and categories are correct.",
      confirmLabel: "Publish article",
      destructive: false,
    },
    archive: {
      title: "Archive this article?",
      description:
        "Archiving hides this article from the public Insights section. The content is kept and can be published again later.",
      confirmLabel: "Archive article",
      destructive: false,
    },
    delete: {
      title: "Delete this article?",
      description: "This permanently deletes the article. This action cannot be undone.",
      confirmLabel: "Delete article",
      destructive: true,
    },
  }[confirmAction];

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted">
            <Link href="/dashboard/posts" className="hover:text-navy hover:underline">
              Posts
            </Link>
            {" / "}
            {isEdit ? "Edit article" : "Create article"}
          </p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-navy">
            {isEdit ? "Edit article" : "Create article"}
          </h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-muted">
            {isEdit
              ? "Update the article below. Saving keeps the current publication status unless you publish or archive explicitly."
              : "New articles are always saved as drafts first. An administrator can publish them when they are ready."}
          </p>
        </div>
        {isEdit ? (
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={post.status} />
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

      <form onSubmit={handleSave} noValidate aria-busy={busy} className="mt-10">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <section aria-labelledby="article-content-heading" className="border border-stone bg-white/60 p-6 sm:p-8">
              <h2 id="article-content-heading" className="font-serif text-2xl text-navy">
                Article
              </h2>

              <div className="mt-6">
                <label htmlFor="post-title" className="block text-sm font-medium text-navy">
                  Title
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  maxLength={255}
                  value={values.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  aria-invalid={fieldErrors.title ? "true" : undefined}
                  aria-describedby={fieldErrors.title ? "post-title-error" : undefined}
                  className={cn(inputClass(fieldErrors.title), "font-serif text-xl")}
                />
                {fieldErrors.title ? (
                  <p id="post-title-error" className="mt-2 text-sm text-error">
                    {fieldErrors.title[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6">
                <label htmlFor="post-slug" className="block text-sm font-medium text-navy">
                  Slug
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  The web address of this article, for example{" "}
                  <span className="font-mono text-navy">/insights/career-advice</span>. Letters, numbers and hyphens only.
                </p>
                <input
                  id="post-slug"
                  type="text"
                  required
                  maxLength={255}
                  value={values.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    updateField("slug", event.target.value);
                  }}
                  aria-invalid={fieldErrors.slug ? "true" : undefined}
                  aria-describedby={fieldErrors.slug ? "post-slug-error" : "post-slug-help"}
                  className={cn(inputClass(fieldErrors.slug), "mt-2 font-mono text-sm")}
                />
                {fieldErrors.slug ? (
                  <p id="post-slug-error" className="mt-2 text-sm text-error">
                    {fieldErrors.slug[0]}
                  </p>
                ) : (
                  <p id="post-slug-help" className="mt-2 text-sm text-muted">
                    {slugTouched
                      ? "Your custom slug will not be overwritten when the title changes."
                      : "Generated from the title until you edit it manually."}
                  </p>
                )}
              </div>

              <div className="mt-6">
                <label htmlFor="post-excerpt" className="block text-sm font-medium text-navy">
                  Excerpt
                </label>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  A short introduction shown in the Insights listing and at the top of the article.
                </p>
                <textarea
                  id="post-excerpt"
                  rows={3}
                  maxLength={1000}
                  value={values.excerpt}
                  onChange={(event) => updateField("excerpt", event.target.value)}
                  aria-invalid={fieldErrors.excerpt ? "true" : undefined}
                  aria-describedby={fieldErrors.excerpt ? "post-excerpt-error" : undefined}
                  className={cn(inputClass(fieldErrors.excerpt), "mt-2")}
                />
                <p className="mt-1 text-right text-xs text-muted">{values.excerpt.length} / 1000</p>
                {fieldErrors.excerpt ? (
                  <p id="post-excerpt-error" className="mt-1 text-sm text-error">
                    {fieldErrors.excerpt[0]}
                  </p>
                ) : null}
              </div>

              <div className="mt-6">
                <span id="post-body-label" className="block text-sm font-medium text-navy">
                  Article content
                </span>
                <div className="mt-2">
                  <RichTextEditor
                    id="post-body"
                    label="Article content"
                    value={values.body}
                    onChange={(value) => updateField("body", value)}
                    error={fieldErrors.body?.[0]}
                    describedBy={fieldErrors.body ? "post-body-error" : undefined}
                  />
                </div>
                {fieldErrors.body ? (
                  <p id="post-body-error" className="mt-2 text-sm text-error">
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
            <section aria-labelledby="publishing-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="publishing-heading" className="font-serif text-xl text-navy">
                Publishing
              </h2>

              {isEdit ? (
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Status</dt>
                    <dd>
                      <StatusBadge status={post.status} />
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Published</dt>
                    <dd className="font-medium text-navy">
                      {post.published_at ? formatDate(post.published_at) : "Not published"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted">Last updated</dt>
                    <dd className="font-medium text-navy">{formatDate(post.updated_at)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  New articles start as <StatusBadge status="draft" /> and are not visible in Insights
                  until an administrator publishes them.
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

                {isEdit && isAdminPublish && post.status !== "published" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction("publish")}
                    className="w-full rounded-[2px] bg-copper px-5 py-3 font-medium text-ivory transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Publish article
                  </button>
                ) : null}

                {isEdit && isAdminArchive && post.status === "published" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmAction("archive")}
                    className="w-full rounded-[2px] border border-navy/30 px-5 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Archive article
                  </button>
                ) : null}

                <Link
                  href="/dashboard/posts"
                  onClick={(event) => {
                    if (requestLeave("/dashboard/posts")) {
                      event.preventDefault();
                    }
                  }}
                  className="inline-flex w-full items-center justify-center rounded-[2px] border border-stone px-5 py-3 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
                >
                  Cancel
                </Link>
              </div>

              {!isAdminPublish && isEdit ? (
                <p className="mt-4 text-sm leading-relaxed text-muted">
                  Publishing and archiving articles is available to administrators.
                </p>
              ) : null}
            </section>

            <section aria-labelledby="categories-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="categories-heading" className="font-serif text-xl text-navy">
                Categories
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {values.category_ids.length === 0
                  ? "No categories selected."
                  : `${values.category_ids.length} selected`}
              </p>

              {unavailableSelected.length > 0 ? (
                <ul className="mt-3 space-y-2" aria-label="Unavailable selected categories">
                  {unavailableSelected.map((id) => (
                    <li
                      key={id}
                      className="flex items-center justify-between gap-2 rounded-[2px] border border-warning/50 bg-warning/5 px-3 py-2 text-sm text-navy"
                    >
                      <span>
                        Unavailable category <span className="text-muted">(no longer exists)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCategory(id)}
                        className="font-medium text-error hover:underline"
                        aria-label={`Remove unavailable category ${id}`}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {categories.length === 0 ? (
                <div className="mt-4 rounded-[2px] border border-dashed border-stone px-4 py-5 text-sm leading-relaxed text-muted">
                  <p>No categories exist yet.</p>
                  <Link
                    href="/dashboard/categories/create"
                    className="mt-2 inline-block font-medium text-navy underline decoration-copper decoration-2 underline-offset-4"
                  >
                    Create a category
                  </Link>
                </div>
              ) : (
                <fieldset className="mt-4">
                  <legend className="sr-only">Assign categories</legend>
                  <ul className="space-y-2">
                    {categories.map((category) => {
                      const checked = values.category_ids.includes(category.id);
                      return (
                        <li key={category.id}>
                          <label
                            className={cn(
                              "flex cursor-pointer items-center gap-3 rounded-[2px] border px-3 py-2.5 text-sm transition-colors",
                              checked
                                ? "border-copper bg-copper/10 text-navy"
                                : "border-stone bg-white text-navy/80 hover:border-copper/60",
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategory(category.id)}
                              aria-describedby={categoryError ? "post-categories-error" : undefined}
                              className="h-4 w-4 shrink-0 accent-[#172b36]"
                            />
                            <span className="font-medium">{category.name}</span>
                            <span className="ml-auto font-mono text-xs text-muted">/{category.slug}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </fieldset>
              )}

              {categoryError ? (
                <p id="post-categories-error" role="alert" className="mt-3 text-sm text-error">
                  {categoryError}
                </p>
              ) : null}

              <Link
                href="/dashboard/categories"
                className="mt-4 inline-block text-sm font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy"
              >
                Manage categories
              </Link>
            </section>

            <section aria-labelledby="featured-image-heading" className="border border-stone bg-white/60 p-6">
              <h2 id="featured-image-heading" className="font-serif text-xl text-navy">
                Featured image
              </h2>
              {post?.featured_image?.url ? (
                <div className="mt-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.featured_image.url}
                    alt={post.featured_image.alt_text || "Current featured image"}
                    className="aspect-[16/10] w-full rounded-[2px] border border-stone object-cover"
                  />
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {post.featured_image.original_name || "Current featured image"} is preserved when you save.
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  No featured image set.
                </p>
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
                Optional. When left blank, Insights falls back to the article title and excerpt.
              </p>

              <div className="mt-4">
                <label htmlFor="post-seo_title" className="block text-sm font-medium text-navy">
                  SEO title
                </label>
                <input
                  id="post-seo_title"
                  type="text"
                  maxLength={255}
                  value={values.seo_title}
                  onChange={(event) => updateField("seo_title", event.target.value)}
                  aria-invalid={fieldErrors.seo_title ? "true" : undefined}
                  aria-describedby={fieldErrors.seo_title ? "post-seo_title-error" : "post-seo_title-count"}
                  className={cn(inputClass(fieldErrors.seo_title), "mt-2")}
                />
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  {fieldErrors.seo_title ? (
                    <p id="post-seo_title-error" className="text-sm text-error">
                      {fieldErrors.seo_title[0]}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p id="post-seo_title-count" className="text-xs text-muted">
                    {values.seo_title.length} characters · around 60 is a useful guide
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="post-seo_description" className="block text-sm font-medium text-navy">
                  SEO description
                </label>
                <textarea
                  id="post-seo_description"
                  rows={3}
                  maxLength={1000}
                  value={values.seo_description}
                  onChange={(event) => updateField("seo_description", event.target.value)}
                  aria-invalid={fieldErrors.seo_description ? "true" : undefined}
                  aria-describedby={
                    fieldErrors.seo_description ? "post-seo_description-error" : "post-seo_description-count"
                  }
                  className={cn(inputClass(fieldErrors.seo_description), "mt-2")}
                />
                <div className="mt-1 flex items-baseline justify-between gap-4">
                  {fieldErrors.seo_description ? (
                    <p id="post-seo_description-error" className="text-sm text-error">
                      {fieldErrors.seo_description[0]}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p id="post-seo_description-count" className="text-xs text-muted">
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
            Deleting permanently removes this article. This cannot be undone.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmAction("delete")}
            className="mt-4 rounded-[2px] border border-error px-5 py-3 font-medium text-error transition-colors hover:bg-error hover:text-ivory disabled:cursor-not-allowed disabled:opacity-60"
          >
            Delete article
          </button>
        </section>
      ) : null}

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
