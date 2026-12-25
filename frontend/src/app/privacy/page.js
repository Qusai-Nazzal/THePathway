import LegalPage, { LegalPlaceholder } from "@/components/legal/LegalPage";

export const metadata = {
  title: "Privacy Policy",
  description:
    "How Pathway handles information submitted through this website, including contact form inquiries, storage, access, security, and your privacy requests.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy | Pathway",
    description:
      "How Pathway handles information submitted through this website, including contact form inquiries, storage, access, security, and your privacy requests.",
    type: "website",
    url: "/privacy",
  },
};

const sections = [
  {
    id: "introduction-and-scope",
    heading: "Introduction and scope",
    content: (
      <>
        <p>
          This Privacy Policy explains what information Pathway collects
          through this website, how that information is used and stored, and
          the choices available to you.
        </p>
        <p>
          It applies to this website and to inquiries submitted through our
          contact form. It does not describe information you may provide to
          Pathway through other channels, such as signed agreements,
          contracts, or in-person engagements, which may be covered by
          separate terms.
        </p>
        <p>
          This document is a draft prepared for owner and legal review.
          Bracketed placeholders highlight facts that Pathway must confirm
          before publication; they are not statements of current practice.
        </p>
      </>
    ),
  },
  {
    id: "information-you-submit",
    heading: "Information you submit through the contact form",
    content: (
      <>
        <p>
          The only personal information this website asks visitors to provide
          is what you choose to enter in our contact form:
        </p>
        <ul>
          <li>
            <strong>Your name</strong> (required)
          </li>
          <li>
            <strong>Your email address</strong> (required)
          </li>
          <li>
            <strong>Your phone number</strong> (optional)
          </li>
          <li>
            <strong>An optional subject</strong>
          </li>
          <li>
            <strong>Your message</strong> (required)
          </li>
        </ul>
        <p>
          There is no visitor account registration on this website. Please
          only include information in your message that is relevant to your
          inquiry, and avoid sending sensitive personal information that is
          not needed for us to respond.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-inquiries",
    heading: "How we use your inquiry",
    content: (
      <>
        <p>
          We use the information you submit to read and respond to your
          inquiry, to understand what you are looking for, and to arrange any
          follow-up conversation you have requested.
        </p>
        <p>
          We do not sell inquiry information, and we do not use it for
          advertising or teach it to automated systems. If you ask us about
          our services, we may use your contact details to reply about those
          services.
        </p>
      </>
    ),
  },
  {
    id: "storage-and-access",
    heading: "How inquiries are stored and accessed",
    content: (
      <>
        <p>
          Contact form submissions are stored in Pathway&rsquo;s content
          management system (CMS) as inquiry records, so that messages can be
          followed up reliably rather than depending on a single inbox.
        </p>
        <p>
          Access is limited to authorised members of the Pathway team who
          have the relevant CMS permissions, through an authenticated account
          with an assigned role. Inquiry records are tracked internally with
          a status (for example, new or handled) so nothing is overlooked.
        </p>
      </>
    ),
  },
  {
    id: "contact-and-communication",
    heading: "Contact and communication",
    content: (
      <>
        <p>
          When you contact us, we will reply using the email address — and,
          if you provide it, the phone number — included in your message.
          Please keep those details accurate so that our reply reaches you.
        </p>
        <p>
          You can also reach us through the <a href="/contact">contact page</a>,
          which is the preferred route for privacy questions and requests.
        </p>
      </>
    ),
  },
  {
    id: "security",
    heading: "Security",
    content: (
      <>
        <p>
          We restrict access to inquiry information to authorised team
          members and require authentication to access the CMS. Access
          permissions are assigned by role, so team members only see what
          their role allows.
        </p>
        <p>
          No method of transmitting or storing information is completely
          secure, and we cannot promise absolute security. We review access
          as part of operating the website and ask visitors to avoid sending
          sensitive information through the contact form that is not needed
          for their inquiry.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    heading: "Data retention",
    content: (
      <p>
        Inquiry information is retained in our CMS so that messages can be
        followed up.{" "}
        <LegalPlaceholder>
          [PLACEHOLDER — Pathway to confirm how long inquiries are retained
          and when they are deleted]
        </LegalPlaceholder>{" "}
        Until that period is confirmed, no specific retention or automatic
        deletion period should be assumed.
      </p>
    ),
  },
  {
    id: "your-rights",
    heading: "Your rights and privacy requests",
    content: (
      <>
        <p>
          You may contact us through the <a href="/contact">contact page</a>{" "}
          to ask what information we hold about you, or to request that it be
          corrected or deleted. When you make a request, we may ask for
          information to confirm your identity before responding, so that we
          do not disclose information to the wrong person.
        </p>
        <p>
          <LegalPlaceholder>
            [PLACEHOLDER — applicable privacy framework, the specific rights
            that apply, and the timeframe for responding are to be confirmed
            for the relevant jurisdiction]
          </LegalPlaceholder>
        </p>
      </>
    ),
  },
  {
    id: "third-party-services",
    heading: "Third-party services and hosting",
    content: (
      <>
        <p>
          As implemented at the time of writing, this website does not run
          analytics or advertising-tracking services, and its fonts and
          photography are served from the website itself rather than loaded
          from third-party trackers.
        </p>
        <p>
          <LegalPlaceholder>
            [PLACEHOLDER — website hosting provider and any service providers
            (“processors”) that handle inquiry data are to be confirmed by
            the owner]
          </LegalPlaceholder>
        </p>
      </>
    ),
  },
  {
    id: "cookies-and-tracking",
    heading: "Cookies and tracking",
    content: (
      <p>
        As implemented at the time of writing, this website does not use
        analytics or advertising-tracking cookies, and the public website
        does not require visitor accounts. Technical cookies that are
        strictly necessary to deliver the website or operate its hosting may
        still be involved.{" "}
        <LegalPlaceholder>
          [PLACEHOLDER — confirm with the hosting provider whether any
          essential cookies are set, and list them here if so]
        </LegalPlaceholder>
      </p>
    ),
  },
  {
    id: "changes-and-effective-date",
    heading: "Changes to this policy and effective date",
    content: (
      <>
        <p>
          We may update this policy when our practices or the website change.
          The current version will be posted on this page with its updated
          date. Material changes will be reflected here before they take
          effect.
        </p>
        <p>
          <LegalPlaceholder>
            [PLACEHOLDER — owner to confirm the publication and effective
            date once the items above are resolved]
          </LegalPlaceholder>
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      crumbLabel="Privacy Policy"
      title="Privacy Policy"
      intro="How Pathway handles information submitted through this website — what we collect, how inquiries are stored and accessed, and how to reach us with privacy requests."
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
