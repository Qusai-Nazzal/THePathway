// Shared Inquiry helpers (client-safe: no secrets, no server imports).

export const INQUIRY_STATUS_OPTIONS = [
  { value: "", label: "All inquiries" },
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "responded", label: "Resolved" },
  { value: "archived", label: "Archived" },
];

export const INQUIRY_STATUS_LABELS = {
  new: "New",
  in_progress: "In progress",
  responded: "Resolved",
  archived: "Archived",
};
