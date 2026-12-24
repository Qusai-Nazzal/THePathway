import { cn } from "@/lib/utils";

export default function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
}) {
  const centered = align === "center";

  return (
    <div className={cn("max-w-2xl", centered && "mx-auto text-center", className)}>
      {eyebrow ? (
        <p
          className={cn(
            "flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-muted",
            centered && "justify-center",
          )}
        >
          <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
          {eyebrow}
          {centered ? (
            <span aria-hidden="true" className="inline-block h-px w-10 bg-copper" />
          ) : null}
        </p>
      ) : null}
      <h2 className="mt-4 font-serif text-3xl leading-tight text-navy sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}
