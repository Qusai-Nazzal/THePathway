import { cn } from "@/lib/utils";
import { INQUIRY_STATUS_LABELS } from "@/lib/admin/inquiries";

const STYLES = {
  new: "border-copper/60 bg-copper/10 text-navy",
  in_progress: "border-slateblue/60 bg-slateblue/10 text-navy",
  responded: "border-success/50 bg-success/10 text-success",
  archived: "border-stone bg-stone/20 text-muted",
};

export default function InquiryStatusBadge({ status }) {
  const label = INQUIRY_STATUS_LABELS[status] ?? status;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        STYLES[status] ?? STYLES.new,
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
