import { Suspense } from "react";
import { DM_Serif_Display, Inter } from "next/font/google";
import Link from "next/link";
import PathwayLogo from "@/components/brand/PathwayLogo";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { isPrerenderPostponeError } from "@/lib/api/client";
import { getNavigation, getPublicSettings } from "@/lib/api/content";
import { FALLBACK_FOOTER_NAVIGATION, FALLBACK_HEADER_NAVIGATION } from "@/lib/site";
import "./globals.css";

const dmSerif = DM_Serif_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dm-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Pathway — International Career Development",
    template: "%s | Pathway",
  },
  description:
    "Pathway is an international career development consultancy helping professionals and organisations navigate their next chapter with clarity and confidence.",
  openGraph: {
    title: "Pathway — International Career Development",
    description:
      "Pathway is an international career development consultancy helping professionals and organisations navigate their next chapter with clarity and confidence.",
    type: "website",
  },
};

function fallbackReason(error) {
  return error?.status ? `HTTP ${error.status}` : "network error";
}

async function SiteHeaderData() {
  let items = FALLBACK_HEADER_NAVIGATION;

  try {
    const navigation = await getNavigation("header");

    if (navigation.length > 0) {
      items = navigation;
    }
  } catch (error) {
    if (isPrerenderPostponeError(error)) {
      throw error;
    }

    console.warn(
      `Navigation API unavailable (${fallbackReason(error)}), using fallback navigation: ${error.message}`,
    );
  }

  return <SiteHeader items={items} />;
}

async function SiteFooterData() {
  let items = FALLBACK_FOOTER_NAVIGATION;
  let settings = {};

  try {
    const navigation = await getNavigation("footer");

    if (navigation.length > 0) {
      items = navigation;
    }
  } catch (error) {
    if (isPrerenderPostponeError(error)) {
      throw error;
    }

    console.warn(
      `Navigation API unavailable (${fallbackReason(error)}), using fallback navigation: ${error.message}`,
    );
  }

  try {
    settings = await getPublicSettings();
  } catch (error) {
    if (isPrerenderPostponeError(error)) {
      throw error;
    }

    console.warn(
      `Public settings API unavailable (${fallbackReason(error)}): ${error.message}`,
    );
  }

  return <SiteFooter items={items} settings={settings} />;
}

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 border-b border-stone border-t-4 border-t-copper bg-ivory/95 backdrop-blur">
      <Container>
        <div className="flex h-20 items-center justify-between gap-6">
          <PathwayLogo />
          <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
            {FALLBACK_HEADER_NAVIGATION.map((item) => (
              <Link
                key={`${item.label}-${item.url}`}
                href={item.url}
                className="border-b-2 border-transparent py-2 text-sm font-medium tracking-wide text-navy/75 transition-colors hover:border-copper hover:text-navy"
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
            <span aria-hidden="true" className="inline-flex h-11 w-11 items-center justify-center lg:hidden">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" focusable="false">
                <path
                  d="M4 7 H20 M4 12 H20 M4 17 H20"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </div>
        </div>
      </Container>
    </header>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${dmSerif.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ivory font-sans text-navy">
        <Suspense fallback={<HeaderFallback />}>
          <SiteHeaderData />
        </Suspense>
        <main className="flex-1">{children}</main>
        <Suspense fallback={<SiteFooter items={FALLBACK_FOOTER_NAVIGATION} settings={{}} />}>
          <SiteFooterData />
        </Suspense>
      </body>
    </html>
  );
}
