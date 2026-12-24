import sanitizeHtml from "sanitize-html";

const SANITIZE_OPTIONS = {
  allowedTags: [
    "p",
    "h2",
    "h3",
    "h4",
    "ul",
    "ol",
    "li",
    "a",
    "strong",
    "em",
    "b",
    "i",
    "blockquote",
    "code",
    "pre",
    "br",
    "img",
    "figure",
    "figcaption",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    img: ["src", "alt", "title", "width", "height"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, rel: "noopener noreferrer" },
    }),
  },
};

export default function ProseContent({ html }) {
  if (!html || !String(html).trim()) {
    return null;
  }

  const source = String(html);

  if (!/<[a-z][\s\S]*>/i.test(source)) {
    const paragraphs = source
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    return (
      <div className="prose-pathway">
        {paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    );
  }

  const cleanHtml = sanitizeHtml(source, SANITIZE_OPTIONS);

  return (
    <div
      className="prose-pathway"
      dangerouslySetInnerHTML={{ __html: cleanHtml }}
    />
  );
}
