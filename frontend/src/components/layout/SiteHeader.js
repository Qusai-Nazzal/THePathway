"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import PathwayLogo from "@/components/brand/PathwayLogo";
import Button from "@/components/ui/Button";
import Container from "./Container";
import { cn } from "@/lib/utils";

export default function SiteHeader({ items = [] }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef(null);

  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (!mobileOpen) {
      return;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  function isActive(item) {
    const target = item.url?.split(/[?#]/)[0];

    if (!target || !pathname) {
      return false;
    }

    if (target === "/") {
      return pathname === "/";
    }

    return pathname === target || pathname.startsWith(`${target}/`);
  }

  function linkProps(item) {
    return item.open_in_new_tab
      ? { target: "_blank", rel: "noreferrer" }
      : {};
  }

  return (
    <header className="sticky top-0 z-50 border-b border-stone border-t-4 border-t-copper bg-ivory/95 backdrop-blur">
      <Container>
        <div className="flex h-20 items-center justify-between gap-6">
          <PathwayLogo />

          <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
            {items.map((item) => (
              <Link
                key={`${item.label}-${item.url}`}
                href={item.url}
                {...linkProps(item)}
                aria-current={isActive(item) ? "page" : undefined}
                className={cn(
                  "border-b-2 border-transparent py-2 text-sm font-medium tracking-wide text-navy/75 transition-colors hover:border-copper hover:text-navy",
                  isActive(item) && "border-copper text-navy",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-flex">
              <Button href="/contact" size="sm" className="whitespace-nowrap">
                Book a consultation
              </Button>
            </span>

            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-navy transition-colors hover:bg-navy/5 lg:hidden"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                {mobileOpen ? (
                  <path
                    d="M5 5 L19 19 M19 5 L5 19"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M4 7 H20 M4 12 H20 M4 17 H20"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </Container>

      {mobileOpen ? (
        <nav id="mobile-navigation" aria-label="Mobile" className="border-t border-stone lg:hidden">
          <Container className="py-2">
            {items.map((item) => (
              <Link
                key={`${item.label}-${item.url}`}
                href={item.url}
                {...linkProps(item)}
                aria-current={isActive(item) ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block border-b border-stone/60 py-4 text-base font-medium text-navy/80 transition-colors last:border-b-0 hover:text-navy",
                  isActive(item) && "text-navy underline decoration-copper decoration-2 underline-offset-8",
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="py-4">
              <Button href="/contact" className="w-full" onClick={() => setMobileOpen(false)}>
                Book a consultation
              </Button>
            </div>
          </Container>
        </nav>
      ) : null}
    </header>
  );
}
