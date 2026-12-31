import { cn } from "@/lib/utils";

export default function VisibilityBadge({ isVisible }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        isVisible
          ? "border-success/50 bg-success/10 text-success"
          : "border-stone bg-stone/20 text-navy",
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {isVisible ? "Visible" : "Hidden"}
    </span>
  );
}
