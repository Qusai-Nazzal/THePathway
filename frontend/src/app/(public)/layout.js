import { Suspense } from "react";
import {
  PublicFooterData,
  PublicHeaderData,
  PublicHeaderFallback,
} from "@/components/layout/PublicChrome";
import SiteFooter from "@/components/layout/SiteFooter";
import { FALLBACK_FOOTER_NAVIGATION } from "@/lib/site";

export const metadata = {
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

export default function PublicLayout({ children }) {
  return (
    <>
      <Suspense fallback={<PublicHeaderFallback />}>
        <PublicHeaderData />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Suspense fallback={<SiteFooter items={FALLBACK_FOOTER_NAVIGATION} settings={{}} />}>
        <PublicFooterData />
      </Suspense>
    </>
  );
}
