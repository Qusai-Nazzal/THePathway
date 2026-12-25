import { cn } from "@/lib/utils";

const ICONS = {
  page: (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M6 3.5h8L19 8v12.5H6z" />
      <path d="M13.5 3.5V8H19" />
      <path d="M9 12.5h6M9 16h6" />
    </svg>
  ),
  post: (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M5 4h14v16H5z" />
      <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4.5" />
    </svg>
  ),
  inquiry: (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </svg>
  ),
};

const VARIANT_CLASSES = {
  default: "border-stone bg-white text-navy",
  draft: "border-stone/50 bg-white/50 text-navy/90",
  pending: "border-copper/40 bg-white text-navy",
};

export default function StatCard({
  label,
  value,
  icon,
  context,
  variant = "default",
}) {
  const Icon = ICONS[icon] ?? ICONS.page;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-[2px] border p-5 transition-colors duration-200 hover:border-copper/50",
        VARIANT_CLASSES[variant],
      )}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={cn(
            "inline-flex items-center justify-center rounded-[2px] p-1.5",
            variant === "pending"
              ? "bg-copper/10 text-copper"
              : "bg-stone/20 text-muted",
          )}
        >
          {Icon}
        </div>
        <span className="ml-auto text-[11px] font-semibold uppercase tracking-wide text-muted">
          {label}
        </span>
      </div>
      <p className="font-serif text-3xl leading-none text-navy">{value}</p>
      {context ? (
        <p className="text-sm leading-relaxed text-muted">{context}</p>
      ) : null}
    </div>
  );
}
