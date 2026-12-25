import { Suspense } from "react";
import {
  PublicFooterData,
  PublicHeaderData,
  PublicHeaderFallback,
} from "@/components/layout/PublicChrome";
import SiteFooter from "@/components/layout/SiteFooter";
import NotFoundState from "@/components/ui/NotFoundState";
import { FALLBACK_FOOTER_NAVIGATION } from "@/lib/site";

export const metadata = {
  title: "Page not found",
  description:
    "The page you are looking for does not exist or may have moved. Return to the Pathway homepage or explore our services.",
};

export default function NotFound() {
  return (
    <>
      <Suspense fallback={<PublicHeaderFallback />}>
        <PublicHeaderData />
      </Suspense>
      <main className="flex-1">
        <NotFoundState />
      </main>
      <Suspense fallback={<SiteFooter items={FALLBACK_FOOTER_NAVIGATION} settings={{}} />}>
        <PublicFooterData />
      </Suspense>
    </>
  );
}
