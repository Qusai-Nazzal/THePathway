import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/admin/pages";

const STYLES = {
  draft: "border-stone bg-stone/20 text-navy",
  published: "border-success/50 bg-success/10 text-success",
  archived: "border-navy/20 bg-navy/5 text-muted",
};

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] ?? status;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        STYLES[status] ?? STYLES.draft,
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
