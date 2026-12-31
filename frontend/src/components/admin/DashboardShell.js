"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import PathwayLogo from "@/components/brand/PathwayLogo";
import { ROLE_LABELS } from "@/lib/auth/constants";
import { cn } from "@/lib/utils";

function Icon({ name, className }) {
  const paths = {
    overview: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
      </>
    ),
    page: (
      <>
        <path d="M6 3.5h8L19 8v12.5H6z" />
        <path d="M13.5 3.5V8H19" />
        <path d="M9 12.5h6M9 16h6" />
      </>
    ),
    article: (
      <>
        <path d="M5 4h14v16H5z" />
        <path d="M8.5 9h7M8.5 12.5h7M8.5 16h4.5" />
      </>
    ),
    service: (
      <>
        <rect x="3.5" y="7" width="17" height="12.5" rx="1.5" />
        <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
        <path d="M3.5 13h17" />
      </>
    ),
    categories: (
      <>
        <path d="M4 4h7l9 9-7 7-9-9z" />
        <circle cx="8" cy="8" r="1.4" />
      </>
    ),
    media: (
      <>
        <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="M4.5 17.5 10 12l3.5 3.5L17 12l2.5 2.5" />
      </>
    ),
    inquiries: (
      <>
        <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
        <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
      </>
    ),
    website: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5Z" />
      </>
    ),
    sparkles: (
      <>
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
        <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" />
      </>
    ),
    navigation: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m15.5 8.5-2 5-5 2 2-5z" />
      </>
    ),
    users: (
      <>
        <circle cx="9.5" cy="8.5" r="3" />
        <path d="M4 19.5c.8-2.8 2.9-4.2 5.5-4.2s4.7 1.4 5.5 4.2" />
        <path d="M15.5 5.8a3 3 0 0 1 0 5.4M17.8 15.6c1.3.6 2.1 1.8 2.5 3.4" />
      </>
    ),
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    chevron: <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />,
    logout: (
      <>
        <path d="M14 4h3.5A1.5 1.5 0 0 1 19 5.5v13A1.5 1.5 0 0 1 17.5 20H14" />
        <path d="M4 12h11M11.5 8.5 15 12l-3.5 3.5" />
      </>
    ),
    external: (
      <>
        <path d="M13 5h6v6" />
        <path d="M19 5 11.5 12.5" />
        <path d="M19 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 18V6A1.5 1.5 0 0 1 5.5 4.5H10" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

function NavItem({ item, pathname, onNavigate }) {
  const isActive = item.href
    ? pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)) ||
      (item.href === "/dashboard" && pathname === "/dashboard")
    : false;

  const classes = cn(
    "flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm font-medium transition-colors",
    item.href
      ? "text-ivory/75 hover:bg-ivory/10 hover:text-ivory"
      : "cursor-not-allowed text-ivory/40",
    isActive && "bg-ivory/10 text-ivory shadow-[inset_2px_0_0_0_var(--color-copper)]",
  );

  const inner = (
    <>
      <Icon name={item.icon} className="h-5 w-5 shrink-0" />
      <span className="flex-1">{item.label}</span>
      {!item.href ? (
        <span className="rounded-full border border-ivory/25 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ivory/50">
          Soon
        </span>
      ) : null}
    </>
  );

  if (!item.href) {
    return (
      <span aria-disabled="true" title="Coming in a later phase" className={classes}>
        {inner}
        <span className="sr-only">(upcoming)</span>
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      onClick={onNavigate}
      className={classes}
    >
      {inner}
    </Link>
  );
}

function SidebarNav({ items, pathname, onNavigate }) {
  return (
    <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-4 py-6">
      <ul className="space-y-1">
        {items.map((item, index) => {
          const isFirstOfGroup =
            item.group && items[index - 1]?.group !== item.group;

          return item.group ? (
            <li key={item.label} className={isFirstOfGroup ? "pt-5 first:pt-0" : ""}>
              {isFirstOfGroup ? (
                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/45">
                  {item.group}
                </p>
              ) : null}
              {item.href ? (
                <NavItem item={item} pathname={pathname} onNavigate={onNavigate} />
              ) : (
                <span aria-disabled="true" title="Coming in a later phase" className="flex cursor-not-allowed items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm font-medium text-ivory/40">
                  <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  <span className="rounded-full border border-ivory/25 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ivory/50">
                    Soon
                  </span>
                  <span className="sr-only">(upcoming)</span>
                </span>
              )}
            </li>
          ) : (
            <li key={item.label}>
              <NavItem item={item} pathname={pathname} onNavigate={onNavigate} />
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function pageContextLabel(pathname, items) {
  const match = items.find(
    (item) =>
      item.href &&
      (pathname === item.href ||
        (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`))),
  );

  if (itemMatchIsOverview(match)) {
    return "Dashboard";
  }

  return match ? match.label : "Dashboard";
}

function itemMatchIsOverview(match) {
  return match?.href === "/dashboard";
}

export default function DashboardShell({ user, navItems, children }) {
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const accountButtonRef = useRef(null);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    if (drawerOpen) {
      closeButtonRef.current?.focus();
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen && !menuOpen) {
      return;
    }

    function handleKeyDown(event) {
      if (event.key !== "Escape") {
        return;
      }

      if (menuOpen) {
        setMenuOpen(false);
        accountButtonRef.current?.focus();
      } else if (drawerOpen) {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event) {
      if (
        menuOpen &&
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [drawerOpen, menuOpen]);

  async function handleLogout() {
    if (signingOut) {
      return;
    }

    setSigningOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // The server-side boundary clears the cookie even when Laravel is
      // unavailable; always return to the sign-in screen.
    } finally {
      setSigningOut(false);
      setMenuOpen(false);
      router.push("/login");
      router.refresh();
    }
  }

  const roleLabel = ROLE_LABELS[user.role] ?? user.role;

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between px-5 pt-6">
        <PathwayLogo variant="light" href="/dashboard" />
        <button
          ref={closeButtonRef}
          type="button"
          onClick={() => {
            setDrawerOpen(false);
            menuButtonRef.current?.focus();
          }}
          aria-label="Close navigation"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-ivory/80 transition-colors hover:bg-ivory/10 hover:text-ivory lg:hidden"
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
      </div>
      <SidebarNav
        items={navItems}
        pathname={pathname}
        onNavigate={() => setDrawerOpen(false)}
      />
      <div className="border-t border-ivory/15 px-4 py-4">
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm font-medium text-ivory/75 transition-colors hover:bg-ivory/10 hover:text-ivory"
        >
          <Icon name="external" className="h-5 w-5 shrink-0" />
          View public website
        </Link>
        <p className="px-3 pt-3 text-xs leading-relaxed text-ivory/45">
          Signed in as {user.name}
        </p>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col bg-navy text-ivory lg:flex">
        {sidebarContent}
      </aside>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => {
              setDrawerOpen(false);
              menuButtonRef.current?.focus();
            }}
            className="absolute inset-0 bg-navy/60"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy text-ivory shadow-soft"
          >
            {sidebarContent}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-stone bg-ivory/95 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-5 sm:px-8">
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-label="Open navigation"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] text-navy transition-colors hover:bg-navy/5 lg:hidden"
            >
              <Icon name="menu" className="h-6 w-6" />
            </button>
            <p className="font-serif text-lg text-navy">
              {pageContextLabel(pathname, navItems)}
            </p>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden rounded-full border border-copper/50 bg-copper/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-navy sm:inline-block">
                {roleLabel}
              </span>

              <div ref={accountMenuRef} className="relative">
                <button
                  ref={accountButtonRef}
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="inline-flex h-11 items-center gap-2 rounded-[2px] px-3 text-sm font-medium text-navy transition-colors hover:bg-navy/5"
                >
                  <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-navy font-serif text-sm text-ivory">
                    {(user.name?.trim()?.[0] ?? "P").toUpperCase()}
                  </span>
                  <span className="hidden max-w-40 truncate sm:block">{user.name}</span>
                  <Icon name="chevron" className={cn("h-4 w-4 transition-transform", menuOpen && "rotate-180")} />
                </button>

                {menuOpen ? (
                  <div
                    role="menu"
                    aria-label="Account"
                    className="absolute right-0 top-full z-50 mt-2 w-72 rounded-[2px] border border-stone bg-white p-5 shadow-soft"
                  >
                    <p className="font-medium text-navy">{user.name}</p>
                    <p className="mt-0.5 break-words text-sm text-muted">{user.email}</p>
                    <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                      {roleLabel}
                    </p>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={signingOut}
                      className="mt-5 flex w-full items-center gap-2.5 rounded-[2px] border border-stone px-4 py-3 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Icon name="logout" className="h-5 w-5" />
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
