// Shared Media Library helpers (client-safe: no secrets, no server imports).

export const MEDIA_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;

export const MEDIA_MIME_OPTIONS = [
  { value: "", label: "All file types" },
  { value: "image/jpeg", label: "JPEG images" },
  { value: "image/png", label: "PNG images" },
  { value: "image/webp", label: "WebP images" },
  { value: "image/gif", label: "GIF images" },
];

export const MEDIA_SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name (A–Z)" },
  { value: "largest", label: "Largest first" },
  { value: "smallest", label: "Smallest first" },
];

export function formatFileSize(bytes) {
  const value = Number(bytes);

  if (!Number.isFinite(value) || value < 0) {
    return "—";
  }

  if (value < 1024) {
    return `${value} B`;
  }

  const units = ["KB", "MB", "GB"];
  let size = value / 1024;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size >= 10 ? Math.round(size) : size.toFixed(1)} ${units[unitIndex]}`;
}

export function mimeTypeLabel(mimeType) {
  switch (mimeType) {
    case "image/jpeg":
      return "JPEG image";
    case "image/png":
      return "PNG image";
    case "image/webp":
      return "WebP image";
    case "image/gif":
      return "GIF image";
    default:
      return mimeType || "Image";
  }
}

export function mediaUsageTotal(item) {
  const counts = item?.featured_counts;
  if (!counts) {
    return 0;
  }

  return (counts.pages ?? 0) + (counts.posts ?? 0) + (counts.services ?? 0);
}

export function validateUploadFile(file) {
  if (!file) {
    return "No file selected.";
  }

  if (!MEDIA_ACCEPT.split(",").includes(file.type)) {
    return "Only JPEG, PNG, WebP and GIF images are supported.";
  }

  if (file.size > MEDIA_MAX_BYTES) {
    return "That file is larger than 10 MB. Please choose a smaller image.";
  }

  if (file.size === 0) {
    return "That file appears to be empty.";
  }

  return null;
}
