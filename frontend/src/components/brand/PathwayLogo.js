import Link from "next/link";
import { cn } from "@/lib/utils";

export default function PathwayLogo({
  href = "/",
  variant = "default",
  className,
}) {
  const isLight = variant === "light";

  return (
    <Link
      href={href}
      aria-label="Pathway — home"
      className={cn("inline-flex items-center gap-3", className)}
    >
      <svg
        width="40"
        height="40"
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className="shrink-0"
      >
        <path
          d="M7 40 H18 L26 28 L31 32 L41 14"
          stroke="#B96D43"
          strokeWidth="3"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <path
          d="M32 13 H41 V22"
          stroke="#B96D43"
          strokeWidth="3"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <circle cx="7" cy="40" r="2.5" fill="#B96D43" />
      </svg>
      <span
        className={cn(
          "font-serif text-xl uppercase tracking-[0.22em]",
          isLight ? "text-ivory" : "text-navy",
        )}
      >
        Pathway
      </span>
    </Link>
  );
}
