"use client";

import { useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export default function MediaImage({
  media,
  title,
  className,
  imageClassName,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority = false,
}) {
  const [failed, setFailed] = useState(false);

  if (media?.url && !failed) {
    return (
      <div className={cn("relative overflow-hidden bg-stone", className)}>
        <Image
          src={media.url}
          alt={media.alt_text || title || ""}
          fill
          priority={priority}
          sizes={sizes}
          className={cn("object-cover", imageClassName)}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={title ? `${title} image` : undefined}
      className={cn("relative overflow-hidden bg-parchment", className)}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 48 48"
        fill="none"
        className="absolute -bottom-10 -right-6 h-52 w-52 text-copper opacity-50"
      >
        <path
          d="M7 40 H18 L26 28 L31 32 L41 14"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="square"
        />
        <path
          d="M32 13 H41 V22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="square"
        />
      </svg>
      {title ? (
        <p className="absolute bottom-5 left-5 max-w-[12rem] font-serif text-xl leading-snug text-navy/70">
          {title}
        </p>
      ) : null}
    </div>
  );
}
