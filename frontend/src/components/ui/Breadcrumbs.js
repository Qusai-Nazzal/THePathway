import Link from "next/link";
import { cn } from "@/lib/utils";

export default function Breadcrumbs({ items = [], className, tone = "default" }) {
  const isLight = tone === "light";
  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-y-1 text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={`${item.label}-${index}`} className="flex items-center">
              {index > 0 ? (
                <span aria-hidden="true" className={cn("mx-2", isLight ? "text-ivory/50" : "text-muted")}>
                  /
                </span>
              ) : null}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={cn("font-medium", isLight ? "text-ivory" : "text-navy")}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className={cn(
                    "underline-offset-4 transition-colors hover:underline hover:decoration-copper",
                    isLight ? "text-ivory/70 hover:text-ivory" : "text-muted hover:text-navy",
                  )}
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
