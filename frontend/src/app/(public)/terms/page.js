import LegalPage, { LegalPlaceholder } from "@/components/legal/LegalPage";

export const metadata = {
  title: "Terms of Use",
  description:
    "The terms governing use of the Pathway website, including permitted use, informational content, contact form submissions, and limitations of liability.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms of Use | Pathway",
    description:
      "The terms governing use of the Pathway website, including permitted use, informational content, contact form submissions, and limitations of liability.",
    type: "website",
    url: "/terms",
  },
};

const sections = [
  {
    id: "acceptance",
    heading: "Acceptance of these terms",
    content: (
      <p>
        By using this website, you agree to these Terms of Use. If you do not
        agree with any part of them, please do not use the website. These
        terms are a draft prepared for owner and legal review; bracketed
        placeholders highlight matters that must be confirmed before
        publication.
      </p>
    ),
  },
  {
    id: "purpose-and-permitted-use",
    heading: "Website purpose and permitted use",
    content: (
      <>
        <p>
          This website presents Pathway, an international career development
          consultancy. It describes our services and philosophy, shares
          articles and resources, and provides a way to contact us.
        </p>
        <p>
          You may use this website for lawful, personal, and informational
          purposes connected with understanding our services or contacting
          us about them.
        </p>
      </>
    ),
  },
  {
    id: "informational-content",
    heading: "Career guidance and informational content",
    content: (
      <>
        <p>
          Articles, guides, and other content on this website are provided
          for general information and reflection. They are not tailored
          personal advice for your individual circumstances, and they should
          be read alongside professional, legal, tax, or financial advice
          where those topics are relevant.
        </p>
        <p>
          Pathway is a career development and guidance consultancy. Nothing
          on this website should be read as recruitment or job-placement
          services, financial advice, or an offer of employment.
        </p>
      </>
    ),
  },
  {
    id: "no-guaranteed-outcomes",
    heading: "No guarantee of employment or career outcomes",
    content: (
      <p>
        We aim to provide thoughtful, practical guidance, but we do not
        guarantee employment, promotion, admission, income, or any other
        specific career outcome. Career decisions involve many factors
        outside any consultancy&rsquo;s control, and results described in
        general terms on this website should not be read as promises about
        your own situation.
      </p>
    ),
  },
  {
    id: "intellectual-property",
    heading: "Intellectual property and content ownership",
    content: (
      <>
        <p>
          Unless otherwise stated, the text, design, and branding on this
          website belong to Pathway or its licensors and may not be copied,
          republished, or reused for commercial purposes without permission.
          You may read, share links to, and print pages for your own personal
          use.
        </p>
        <p>
          Photography credited in our footer and asset documentation is used
          under Creative Commons licences from its creators, as noted on this
          website.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    heading: "Acceptable use",
    content: (
      <>
        <p>When using this website, you agree not to:</p>
        <ul>
          <li>Use the website unlawfully or for a fraudulent purpose;</li>
          <li>
            Attempt to gain unauthorised access to the website, our CMS, or
            another person&rsquo;s information;
          </li>
          <li>
            Interfere with the operation of the website or impose an
            unreasonable burden on its infrastructure;
          </li>
          <li>
            Misrepresent your identity or impersonate another person or
            organisation.
          </li>
        </ul>
        <p>
          We may restrict access where use appears to breach these terms.
        </p>
      </>
    ),
  },
  {
    id: "contact-form-submissions",
    heading: "Contact form submissions",
    content: (
      <>
        <p>
          Please provide accurate information when you contact us, and only
          include details relevant to your inquiry. Submitting the form does
          not create a client relationship or any agreement to provide
          services; any engagement would be agreed separately.
        </p>
        <p>
          We may not respond to abusive, unlawful, or clearly automated
          submissions. Information you submit is handled as described in our{" "}
          <a href="/privacy">Privacy Policy</a>.
        </p>
      </>
    ),
  },
  {
    id: "external-links",
    heading: "External links",
    content: (
      <p>
        This website may link to third-party websites for reference. Those
        websites are not controlled by Pathway, and we are not responsible
        for their content, availability, or privacy practices. A link does
        not imply endorsement.
      </p>
    ),
  },
  {
    id: "availability-and-changes",
    heading: "Availability and changes to the website",
    content: (
      <p>
        We may change, suspend, or withdraw parts of this website at any
        time, and we do not guarantee that the website will always be
        available or free from errors. Content may be updated or removed
        without notice.
      </p>
    ),
  },
  {
    id: "limitation-of-liability",
    heading: "Limitation of liability",
    content: (
      <>
        <p>
          To the fullest extent permitted by applicable law, Pathway is not
          liable for indirect or consequential loss arising from use of, or
          inability to use, this website or reliance on its general
          informational content. Nothing in these terms limits liability
          that cannot lawfully be limited.
        </p>
        <p>
          <LegalPlaceholder>
            [PLACEHOLDER — governing jurisdiction for these terms is to be
            confirmed by the owner with legal review]
          </LegalPlaceholder>
        </p>
      </>
    ),
  },
  {
    id: "changes-to-these-terms",
    heading: "Changes to these terms",
    content: (
      <p>
        We may update these terms from time to time. The current version will
        be posted on this page with its updated date, and continued use of
        the website after a change takes effect constitutes acceptance of
        the updated terms.
      </p>
    ),
  },
  {
    id: "contact",
    heading: "Contact information",
    content: (
      <>
        <p>
          Questions about these terms can be sent through our{" "}
          <a href="/contact">contact page</a>.
        </p>
        <p>
          <LegalPlaceholder>
            [PLACEHOLDER — registered legal name, business address, and
            formal contact details to be confirmed by the owner; do not
            publish until verified]
          </LegalPlaceholder>
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      crumbLabel="Terms of Use"
      title="Terms of Use"
      intro="The terms that govern use of the Pathway website — what the site is for, how its content should be used, and the limits of what it provides."
      updated={
        <>
          Last updated: 25 December 2026 · Draft for owner and legal review —
          bracketed placeholders must be resolved before publication.
        </>
      }
      sections={sections}
    />
  );
}
