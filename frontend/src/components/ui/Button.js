import Link from "next/link";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-navy text-ivory hover:bg-navy-light",
  secondary:
    "border border-navy/30 bg-transparent text-navy hover:border-copper hover:bg-copper/10",
  ghost:
    "text-navy underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy",
  ivory: "bg-ivory text-navy hover:bg-stone",
  outlineLight:
    "border border-ivory/40 bg-transparent text-ivory hover:border-ivory hover:bg-ivory/10",
};

const sizes = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-3 text-base",
  lg: "px-8 py-3.5 text-base",
};

export default function Button({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded-[2px] font-medium tracking-wide transition-colors duration-200",
    variants[variant],
    sizes[size],
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  );
}
