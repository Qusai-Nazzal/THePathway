"use client";

import { useState } from "react";
import { formatFileSize, mimeTypeLabel } from "@/lib/admin/media";
import MediaPickerDialog from "./MediaPickerDialog";

/**
 * Featured-image control shared by the Page, Post and Service editors.
 * Holds the preview locally; the owning editor stores the selected media ID
 * (or null) in its form values and always sends it on save, so an existing
 * image is preserved — and only cleared when the user explicitly removes it.
 */
export default function FeaturedImageField({
  valueId = null,
  initialPreview = null,
  onChange,
  error = null,
  errorId = "featured-image-error",
}) {
  const [preview, setPreview] = useState(initialPreview);
  const [pickerOpen, setPickerOpen] = useState(false);

  function handleConfirm(item) {
    setPickerOpen(false);
    setPreview(item);
    onChange(item ? item.id : null, item);
  }

  function handleRemove() {
    setPreview(null);
    onChange(null, null);
  }

  const hasImage = Boolean(valueId || preview?.url);

  return (
    <div>
      {hasImage && preview?.url ? (
        <div className="mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview.url}
            alt={preview.alt_text || preview.original_name || "Featured image preview"}
            className="aspect-[16/10] w-full rounded-[2px] border border-stone object-cover"
          />
          <p className="mt-2 truncate text-sm text-muted">
            <span className="font-medium text-navy">
              {preview.original_name || "Current featured image"}
            </span>
            {preview.mime_type ? ` · ${mimeTypeLabel(preview.mime_type)}` : ""}
            {preview.size ? ` · ${formatFileSize(preview.size)}` : ""}
            {preview.width && preview.height ? ` · ${preview.width} × ${preview.height}` : ""}
          </p>
        </div>
      ) : (
        <div className="mt-3 flex aspect-[16/10] w-full items-center justify-center rounded-[2px] border border-dashed border-stone bg-stone/10 px-4 text-center text-sm text-muted">
          No featured image selected.
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="rounded-[2px] bg-navy px-4 py-2.5 font-medium text-ivory transition-colors hover:bg-navy-light"
        >
          {hasImage ? "Change image" : "Choose image"}
        </button>
        {hasImage ? (
          <button
            type="button"
            onClick={handleRemove}
            className="rounded-[2px] border border-error/60 px-4 py-2.5 font-medium text-error transition-colors hover:bg-error hover:text-ivory"
          >
            Remove image
          </button>
        ) : null}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted">
        Choosing a new image replaces the current one when you save. Removing it clears the featured image.
      </p>

      {error ? (
        <p id={errorId} role="alert" className="mt-2 text-sm text-error">
          {error}
        </p>
      ) : null}

      <MediaPickerDialog
        open={pickerOpen}
        currentId={valueId}
        onClose={() => setPickerOpen(false)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
