// Website settings catalogue mirrored from backend config/settings.php.
// Laravel validates against its own catalogue; this list only drives the UI.
export const SETTINGS_SECTIONS = [
  {
    id: "general",
    title: "General",
    description: "The website's name and a short description used in titles and search results.",
    fields: [
      { key: "site_name", label: "Site name", type: "text", max: 255, help: "Shown as the default site name in page titles." },
      { key: "site_tagline", label: "Site tagline", type: "text", max: 255, help: "A short tagline describing the consultancy." },
      { key: "site_description", label: "Site description", type: "textarea", max: 1000, help: "Default description used when a page has no SEO description." },
    ],
  },
  {
    id: "contact",
    title: "Contact information",
    description: "Contact details shown in the footer and on the contact page.",
    fields: [
      { key: "contact_email", label: "Contact email", type: "email", max: 255, help: "The public email address visitors can reach Pathway at." },
      { key: "contact_phone", label: "Contact phone", type: "text", max: 50, help: "Optional public phone number." },
    ],
  },
  {
    id: "footer",
    title: "Footer",
    description: "Text displayed at the bottom of every public page.",
    fields: [
      { key: "footer_text", label: "Footer text", type: "textarea", max: 1000, help: "Leave empty to hide this text." },
    ],
  },
  {
    id: "internal",
    title: "Internal notifications",
    description: "Team-only settings. These values are never shown on the public website.",
    fields: [
      {
        key: "inquiry_notification_email",
        label: "Inquiry notification email",
        type: "email",
        max: 255,
        help: "Where the team is notified about new contact form inquiries.",
      },
    ],
  },
];

export const SETTING_KEYS = SETTINGS_SECTIONS.flatMap((section) =>
  section.fields.map((field) => field.key),
);
