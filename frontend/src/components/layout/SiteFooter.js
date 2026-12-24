import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import PathwayLogo from "@/components/brand/PathwayLogo";
import Container from "./Container";

async function CopyrightYear() {
  await connection();
  const year = new Date().getFullYear();

  return <span>© {year} Pathway. All rights reserved.</span>;
}

export default function SiteFooter({ items = [], settings = {} }) {
  const email = settings.contact_email;
  const phone = settings.contact_phone;

  return (
    <footer id="contact" className="bg-navy text-ivory">
      <Container className="py-16 sm:py-20">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr] md:gap-16">
          <div>
            <PathwayLogo variant="light" />
            <p className="mt-6 max-w-sm text-base leading-relaxed text-ivory/70">
              Pathway is an international career development consultancy,
              helping professionals navigate their next chapter with clarity
              and confidence.
            </p>
            {settings.footer_text ? (
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-ivory/60">
                {settings.footer_text}
              </p>
            ) : null}
          </div>

          <nav aria-label="Footer">
            <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-ivory/90">
              Explore
            </h2>
            <ul className="mt-5 space-y-3">
              {items.map((item) => (
                <li key={`${item.label}-${item.url}`}>
                  <Link
                    href={item.url}
                    {...(item.open_in_new_tab
                      ? { target: "_blank", rel: "noreferrer" }
                      : {})}
                    className="text-base text-ivory/75 underline-offset-4 transition-colors hover:text-ivory hover:underline hover:decoration-copper"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-ivory/90">
              Contact
            </h2>
            {email || phone ? (
              <ul className="mt-5 space-y-3 text-base text-ivory/75">
                {email ? (
                  <li>
                    <a
                      href={`mailto:${email}`}
                      className="underline-offset-4 transition-colors hover:text-ivory hover:underline hover:decoration-copper"
                    >
                      {email}
                    </a>
                  </li>
                ) : null}
                {phone ? (
                  <li>
                    <a
                      href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                      className="underline-offset-4 transition-colors hover:text-ivory hover:underline hover:decoration-copper"
                    >
                      {phone}
                    </a>
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="mt-5 text-base leading-relaxed text-ivory/70">
                Reach out through the pathways below and a member of our
                team will respond personally.
              </p>
            )}
          </div>
        </div>
      </Container>

      <div className="border-t border-ivory/15">
        <Container className="py-6 text-sm text-ivory/60">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p>
            <Suspense fallback={<span>© Pathway. All rights reserved.</span>}>
              <CopyrightYear />
            </Suspense>
          </p>
            <ul className="flex items-center gap-6">
              <li>
                <Link href="/privacy" className="underline-offset-4 transition-colors hover:text-ivory hover:underline hover:decoration-copper">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="underline-offset-4 transition-colors hover:text-ivory hover:underline hover:decoration-copper">
                  Terms
                </Link>
              </li>
            </ul>
          </div>
          <p className="mt-3 text-xs text-ivory/45">
            Photography: Shixart1985 via Wikimedia Commons (CC BY 2.0). See docs/frontend-assets.md.
          </p>
        </Container>
      </div>
    </footer>
  );
}
