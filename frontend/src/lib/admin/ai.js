// AI Content Assistant helpers (client-safe: no secrets, no server imports).

export const AI_OPERATIONS = [
  { value: "generate_article", label: "Generate article" },
  { value: "rewrite", label: "Rewrite" },
  { value: "improve", label: "Improve writing" },
  { value: "expand", label: "Expand" },
  { value: "summarize", label: "Summarize" },
  { value: "seo_metadata", label: "SEO metadata" },
];

export const AI_TONES = [
  { value: "professional", label: "Professional" },
  { value: "encouraging", label: "Encouraging" },
  { value: "friendly", label: "Friendly" },
  { value: "formal", label: "Formal" },
  { value: "concise", label: "Concise" },
];

export const AI_LENGTHS = [
  { value: "short", label: "Short (400–600 words)" },
  { value: "medium", label: "Medium (700–1000 words)" },
  { value: "long", label: "Long (1200–1600 words)" },
];

export function canUseAi(abilities) {
  return Array.isArray(abilities) && abilities.includes("ai.use");
}

export const AI_POST_DRAFT_KEY = "pathway-ai-post-draft";
export const AI_PREFILL_KEY = "pathway-ai-prefill";
