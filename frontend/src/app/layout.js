import { Suspense } from "react";
import { DM_Serif_Display, Inter } from "next/font/google";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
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
  title: {
    default: "Pathway — International Career Development",
    template: "%s | Pathway",
  },
  description:
    "Pathway is an international career development consultancy helping professionals and organisations navigate their next chapter with clarity and confidence.",
};

async function SiteHeaderData() {
  let items = FALLBACK_HEADER_NAVIGATION;

  try {
    const navigation = await getNavigation("header");

    if (navigation.length > 0) {
      items = navigation;
    }
  } catch (error) {
    console.warn(`Navigation API unavailable, using fallback navigation: ${error.message}`);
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
    console.warn(`Navigation API unavailable, using fallback navigation: ${error.message}`);
  }

  try {
    settings = await getPublicSettings();
  } catch (error) {
    console.warn(`Public settings API unavailable: ${error.message}`);
  }

  return <SiteFooter items={items} settings={settings} />;
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${dmSerif.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ivory font-sans text-navy">
        <Suspense fallback={<SiteHeader items={FALLBACK_HEADER_NAVIGATION} />}>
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
