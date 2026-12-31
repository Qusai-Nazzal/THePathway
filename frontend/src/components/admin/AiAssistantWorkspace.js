"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  AI_LENGTHS,
  AI_OPERATIONS,
  AI_POST_DRAFT_KEY,
  AI_PREFILL_KEY,
  AI_TONES,
} from "@/lib/admin/ai";
import RichTextEditor from "./RichTextEditor";

const TRANSFORM_OPERATIONS = new Set(["rewrite", "improve", "expand", "summarize"]);

export default function AiAssistantWorkspace({ configured = false }) {
  const router = useRouter();

  // One-time prefill from the post editor (read during initial render).
  const [prefill] = useState(() => {
    try {
      const raw = sessionStorage.getItem(AI_PREFILL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.removeItem(AI_PREFILL_KEY);
    } catch {
      // Storage unavailable; prefill simply does not persist.
    }
  }, []);

  const [operation, setOperation] = useState(prefill?.operation ?? "generate_article");
  const [topic, setTopic] = useState("");
  const [instructions, setInstructions] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("professional");
  const [length, setLength] = useState("medium");
  const [keywords, setKeywords] = useState("");
  const [sourceContent, setSourceContent] = useState(prefill?.content ?? "");
  const [articleTitle, setArticleTitle] = useState(prefill?.title ?? "");
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [copyFeedback, setCopyFeedback] = useState("");

  const isGenerate = operation === "generate_article";
  const isSeo = operation === "seo_metadata";
  const isTransform = TRANSFORM_OPERATIONS.has(operation);

  async function handleGenerate(event) {
    event.preventDefault();
    if (generating || !configured) return;

    setGenerating(true);
    setGeneralError("");
    setNotice("");
    setFieldErrors({});
    setResult(null);
    setCopyFeedback("");

    const body = {
      operation,
      tone,
      instructions: instructions.trim() || null,
    };

    if (isGenerate) {
      body.topic = topic.trim();
      body.audience = audience.trim() || null;
      body.keywords = keywords.trim() || null;
      body.length = length;
    } else if (isSeo) {
      body.title = articleTitle.trim();
      body.content = sourceContent.trim() || null;
    } else {
      body.content = sourceContent;
      body.audience = audience.trim() || null;
    }

    try {
      const response = await fetch("/api/admin/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setResult(payload.data);
        setNotice("Draft generated. Review and edit it below — nothing is saved until you continue to the post editor.");
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/ai-assistant")}`);
        return;
      }

      if (response.status === 403) {
        setGeneralError("You do not have permission to use the AI assistant.");
        return;
      }

      if (response.status === 422 && payload?.errors) {
        setFieldErrors(payload.errors);
        setGeneralError(payload.message || "Please fix the highlighted fields.");
        return;
      }

      setGeneralError(
        payload?.message || "The AI request failed. Please try again.",
      );
    } catch {
      setGeneralError("The Pathway service is unavailable. Please try again shortly.");
    } finally {
      setGenerating(false);
    }
  }

  function continueToPostEditor() {
    if (!result) return;
    try {
      sessionStorage.setItem(
        AI_POST_DRAFT_KEY,
        JSON.stringify({
          title: result.title ?? "",
          excerpt: result.excerpt ?? "",
          body: result.body ?? "",
          seo_title: result.seo_title ?? "",
          seo_description: result.seo_description ?? "",
        }),
      );
    } catch {
      setGeneralError("Could not transfer the draft to the post editor in this browser. Copy the content manually instead.");
      return;
    }
    router.push("/dashboard/posts/create");
  }

  async function copyResultText() {
    if (!result) return;
    const text = isGenerate
      ? [result.title, "", result.excerpt, "", stripTags(result.body ?? "")].join("\n")
      : isSeo
        ? `${result.seo_title ?? ""}\n${result.seo_description ?? ""}`
        : stripTags(result.content ?? "");
    try {
      await navigator.clipboard.writeText(text);
      setCopyFeedback("Copied to clipboard.");
    } catch {
      setCopyFeedback("Copy failed — select the text manually.");
    }
  }

  function discardResult() {
    setResult(null);
    setNotice("");
    setCopyFeedback("");
  }

  const inputClass = (hasError) =>
    cn(
      "mt-2 w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors focus:border-copper",
      hasError ? "border-error" : "border-stone hover:border-navy/40",
    );

  const generateLabel = isGenerate
    ? "Generate article draft"
    : isSeo
      ? "Generate SEO metadata"
      : "Generate result";

  return (
    <div>
      {!configured ? (
        <div role="alert" className="mb-8 rounded-[2px] border border-warning/60 bg-warning/5 px-5 py-4">
          <h2 className="font-medium text-navy">AI assistant is not configured</h2>
          <p className="mt-1 leading-relaxed text-muted">
            No AI provider credentials are set on the server, so generation is unavailable.
            Everything else in the CMS works normally. An administrator can enable it by setting{" "}
            <span className="font-mono text-navy">AI_API_KEY</span> (and optionally{" "}
            <span className="font-mono text-navy">AI_BASE_URL</span> /{" "}
            <span className="font-mono text-navy">AI_MODEL</span>) in the server environment and restarting the backend.
          </p>
        </div>
      ) : (
        <div role="status" className="mb-8 flex items-center gap-2 rounded-[2px] border border-success/50 bg-success/5 px-5 py-3 text-sm text-navy">
          <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
          AI provider configured and ready.
        </div>
      )}

      {notice ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      {generalError ? (
        <div role="alert" className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Generation failed</p>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12">
        <section aria-labelledby="ai-input-heading" className="border border-stone bg-white/60 p-6 sm:p-8 lg:col-span-5">
          <h2 id="ai-input-heading" className="font-serif text-2xl text-navy">
            What would you like to do?
          </h2>

          <form onSubmit={handleGenerate} noValidate aria-busy={generating}>
            <fieldset disabled={!configured || generating} className="mt-6 space-y-6">
              <div>
                <span className="block text-sm font-medium text-navy">Operation</span>
                <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="AI operation">
                  {AI_OPERATIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={operation === option.value}
                      onClick={() => {
                        setOperation(option.value);
                        setFieldErrors({});
                      }}
                      className={cn(
                        "rounded-[2px] border px-3.5 py-2 text-sm font-medium transition-colors",
                        operation === option.value
                          ? "border-navy bg-navy text-ivory"
                          : "border-stone bg-white text-navy hover:border-copper hover:bg-copper/10",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {isGenerate ? (
                <>
                  <div>
                    <label htmlFor="ai-topic" className="block text-sm font-medium text-navy">
                      Topic or working title
                    </label>
                    <input
                      id="ai-topic"
                      type="text"
                      required
                      maxLength={300}
                      value={topic}
                      onChange={(event) => setTopic(event.target.value)}
                      aria-invalid={fieldErrors.topic ? "true" : undefined}
                      aria-describedby={fieldErrors.topic ? "ai-topic-error" : undefined}
                      placeholder="e.g. Preparing for a career change after 40"
                      className={inputClass(Boolean(fieldErrors.topic))}
                    />
                    {fieldErrors.topic ? (
                      <p id="ai-topic-error" className="mt-2 text-sm text-error">
                        {fieldErrors.topic[0]}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <label htmlFor="ai-audience" className="block text-sm font-medium text-navy">
                      Intended audience <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id="ai-audience"
                      type="text"
                      maxLength={120}
                      value={audience}
                      onChange={(event) => setAudience(event.target.value)}
                      placeholder="e.g. Mid-career professionals"
                      className={inputClass(Boolean(fieldErrors.audience))}
                    />
                    {fieldErrors.audience ? (
                      <p className="mt-2 text-sm text-error">{fieldErrors.audience[0]}</p>
                    ) : null}
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ai-tone" className="block text-sm font-medium text-navy">
                        Tone
                      </label>
                      <select
                        id="ai-tone"
                        value={tone}
                        onChange={(event) => setTone(event.target.value)}
                        className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy focus:border-copper"
                      >
                        {AI_TONES.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ai-length" className="block text-sm font-medium text-navy">
                        Approximate length
                      </label>
                      <select
                        id="ai-length"
                        value={length}
                        onChange={(event) => setLength(event.target.value)}
                        className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy focus:border-copper"
                      >
                        {AI_LENGTHS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ai-keywords" className="block text-sm font-medium text-navy">
                      Target keywords <span className="font-normal text-muted">(optional)</span>
                    </label>
                    <input
                      id="ai-keywords"
                      type="text"
                      maxLength={255}
                      value={keywords}
                      onChange={(event) => setKeywords(event.target.value)}
                      placeholder="Comma-separated, woven in naturally"
                      className={inputClass(Boolean(fieldErrors.keywords))}
                    />
                    {fieldErrors.keywords ? (
                      <p className="mt-2 text-sm text-error">{fieldErrors.keywords[0]}</p>
                    ) : null}
                  </div>
                </>
              ) : isSeo ? (
                <>
                  <div>
                    <label htmlFor="ai-article-title" className="block text-sm font-medium text-navy">
                      Article title
                    </label>
                    <input
                      id="ai-article-title"
                      type="text"
                      required
                      maxLength={255}
                      value={articleTitle}
                      onChange={(event) => setArticleTitle(event.target.value)}
                      aria-invalid={fieldErrors.title ? "true" : undefined}
                      aria-describedby={fieldErrors.title ? "ai-article-title-error" : undefined}
                      className={inputClass(Boolean(fieldErrors.title))}
                    />
                    {fieldErrors.title ? (
                      <p id="ai-article-title-error" className="mt-2 text-sm text-error">
                        {fieldErrors.title[0]}
                      </p>
                    ) : null}
                  </div>
                  <div>
                    <label htmlFor="ai-seo-content" className="block text-sm font-medium text-navy">
                      Article content <span className="font-normal text-muted">(optional context)</span>
                    </label>
                    <textarea
                      id="ai-seo-content"
                      rows={8}
                      maxLength={20000}
                      value={sourceContent}
                      onChange={(event) => setSourceContent(event.target.value)}
                      className={inputClass(Boolean(fieldErrors.content))}
                    />
                    <p className="mt-1 text-right text-xs text-muted">{sourceContent.length} / 20000</p>
                    {fieldErrors.content ? (
                      <p className="mt-1 text-sm text-error">{fieldErrors.content[0]}</p>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="ai-source" className="block text-sm font-medium text-navy">
                      Source content
                    </label>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Paste HTML or plain text. The original is never overwritten — the result appears separately and unchanged unless you choose to use it.
                    </p>
                    <textarea
                      id="ai-source"
                      rows={10}
                      required
                      maxLength={20000}
                      value={sourceContent}
                      onChange={(event) => setSourceContent(event.target.value)}
                      aria-invalid={fieldErrors.content ? "true" : undefined}
                      aria-describedby={fieldErrors.content ? "ai-source-error" : undefined}
                      className={inputClass(Boolean(fieldErrors.content))}
                    />
                    <div className="mt-1 flex items-baseline justify-between gap-4">
                      {fieldErrors.content ? (
                        <p id="ai-source-error" className="text-sm text-error">
                          {fieldErrors.content[0]}
                        </p>
                      ) : (
                        <span />
                      )}
                      <p className="text-xs text-muted">{sourceContent.length} / 20000</p>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="ai-tone-transform" className="block text-sm font-medium text-navy">
                      Tone
                    </label>
                    <select
                      id="ai-tone-transform"
                      value={tone}
                      onChange={(event) => setTone(event.target.value)}
                      className="mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy focus:border-copper"
                    >
                      {AI_TONES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label htmlFor="ai-instructions" className="block text-sm font-medium text-navy">
                  Brief and instructions <span className="font-normal text-muted">(optional)</span>
                </label>
                <textarea
                  id="ai-instructions"
                  rows={3}
                  maxLength={1000}
                  value={instructions}
                  onChange={(event) => setInstructions(event.target.value)}
                  placeholder={isGenerate ? "Key points to cover, structure, things to avoid…" : "Anything specific to focus on…"}
                  className={inputClass(Boolean(fieldErrors.instructions))}
                />
                {fieldErrors.instructions ? (
                  <p className="mt-2 text-sm text-error">{fieldErrors.instructions[0]}</p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={generating || !configured}
                className="w-full rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generating ? "Generating… this can take a moment" : generateLabel}
              </button>
              <p className="text-xs leading-relaxed text-muted">
                Generated content is a draft suggestion only. Review it carefully — facts, tone and advice remain your editorial responsibility. Nothing is published automatically.
              </p>
            </fieldset>
          </form>
        </section>

        <section aria-labelledby="ai-result-heading" className="lg:col-span-7">
          <h2 id="ai-result-heading" className="font-serif text-2xl text-navy">
            Result
          </h2>

          {!result ? (
            <div className="mt-4 border border-dashed border-stone bg-white/40 px-6 py-16 text-center">
              <p className="font-serif text-xl text-navy">
                {generating ? "Generating your draft…" : "No result yet"}
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
                {generating
                  ? "Please wait while the assistant works. You can keep this page open."
                  : "Choose an operation, add your brief or source content, and generate. Results appear here for your review."}
              </p>
              {generating ? (
                <div className="mt-6 flex justify-center" role="status" aria-label="Generating">
                  <span aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-2 border-stone border-t-copper" />
                </div>
              ) : null}
            </div>
          ) : isGenerate ? (
            <ArticleResult
              result={result}
              onChange={(next) => setResult(next)}
              onContinue={continueToPostEditor}
              onRegenerate={handleGenerate}
              onDiscard={discardResult}
              onCopy={copyResultText}
              copyFeedback={copyFeedback}
              busy={generating}
            />
          ) : isSeo ? (
            <SeoResult
              result={result}
              onChange={(next) => setResult(next)}
              onDiscard={discardResult}
              onCopy={copyResultText}
              copyFeedback={copyFeedback}
            />
          ) : (
            <TransformResult
              result={result}
              source={sourceContent}
              onChange={(next) => setResult(next)}
              onDiscard={discardResult}
              onCopy={copyResultText}
              copyFeedback={copyFeedback}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function stripTags(html) {
  return String(html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function ResultActions({ onDiscard, onCopy, copyFeedback, children }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone pt-5">
      {children}
      <button
        type="button"
        onClick={onCopy}
        className="rounded-[2px] border border-navy/30 px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
      >
        Copy result
      </button>
      <button
        type="button"
        onClick={onDiscard}
        className="rounded-[2px] border border-stone px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10"
      >
        Discard
      </button>
      {copyFeedback ? (
        <span role="status" className="text-sm text-success">
          {copyFeedback}
        </span>
      ) : null}
    </div>
  );
}

function ArticleResult({ result, onChange, onContinue, onRegenerate, onDiscard, onCopy, copyFeedback, busy }) {
  const fieldClass =
    "mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors hover:border-navy/40 focus:border-copper";

  return (
    <div className="mt-4 space-y-6 border border-stone bg-white/60 p-6 sm:p-8">
      <p className="text-sm leading-relaxed text-muted">
        AI draft — nothing is saved yet. Edit freely, then continue to the post editor to review and save it as an unpublished draft.
      </p>

      <div>
        <label htmlFor="ai-result-title" className="block text-sm font-medium text-navy">
          Suggested title
        </label>
        <input
          id="ai-result-title"
          type="text"
          maxLength={255}
          value={result.title ?? ""}
          onChange={(event) => onChange({ ...result, title: event.target.value })}
          className={cn(fieldClass, "font-serif text-xl")}
        />
      </div>

      <div>
        <label htmlFor="ai-result-excerpt" className="block text-sm font-medium text-navy">
          Suggested excerpt
        </label>
        <textarea
          id="ai-result-excerpt"
          rows={3}
          maxLength={1000}
          value={result.excerpt ?? ""}
          onChange={(event) => onChange({ ...result, excerpt: event.target.value })}
          className={fieldClass}
        />
      </div>

      <div>
        <span className="block text-sm font-medium text-navy">Suggested article body</span>
        <div className="mt-2">
          <RichTextEditor
            id="ai-result-body"
            label="Generated article body"
            value={result.body ?? ""}
            onChange={(value) => onChange({ ...result, body: value })}
          />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="ai-result-seo-title" className="block text-sm font-medium text-navy">
            SEO title
          </label>
          <input
            id="ai-result-seo-title"
            type="text"
            maxLength={255}
            value={result.seo_title ?? ""}
            onChange={(event) => onChange({ ...result, seo_title: event.target.value })}
            className={fieldClass}
          />
          <p className="mt-1 text-right text-xs text-muted">{(result.seo_title ?? "").length} / 255</p>
        </div>
        <div>
          <label htmlFor="ai-result-seo-description" className="block text-sm font-medium text-navy">
            SEO description
          </label>
          <textarea
            id="ai-result-seo-description"
            rows={3}
            maxLength={1000}
            value={result.seo_description ?? ""}
            onChange={(event) => onChange({ ...result, seo_description: event.target.value })}
            className={fieldClass}
          />
          <p className="mt-1 text-right text-xs text-muted">{(result.seo_description ?? "").length} / 1000</p>
        </div>
      </div>

      <ResultActions onDiscard={onDiscard} onCopy={onCopy} copyFeedback={copyFeedback}>
        <button
          type="button"
          onClick={onContinue}
          className="rounded-[2px] bg-navy px-5 py-2.5 font-medium text-ivory transition-colors hover:bg-navy-light"
        >
          Continue to post editor
        </button>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={busy}
          className="rounded-[2px] border border-stone px-4 py-2.5 font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:opacity-50"
        >
          Regenerate
        </button>
      </ResultActions>
    </div>
  );
}

function TransformResult({ result, source, onChange, onDiscard, onCopy, copyFeedback }) {
  return (
    <div className="mt-4 space-y-6">
      <div className="border border-stone bg-white/60 p-6 sm:p-8">
        <h3 className="font-serif text-xl text-navy">Generated result</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Editable suggestion only — your original remains unchanged above/below until you choose to use this.
        </p>
        <div className="mt-4">
          <RichTextEditor
            id="ai-transform-result"
            label="Transformed content"
            value={result.content ?? ""}
            onChange={(value) => onChange({ ...result, content: value })}
          />
        </div>
        <ResultActions onDiscard={onDiscard} onCopy={onCopy} copyFeedback={copyFeedback}>
          <span className="text-sm text-muted">Copy it into your editor, or keep editing here first.</span>
        </ResultActions>
      </div>

      <details className="border border-stone bg-white/40 p-6">
        <summary className="cursor-pointer font-medium text-navy">View original content</summary>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">{stripTags(source)}</p>
      </details>
    </div>
  );
}

function SeoResult({ result, onChange, onDiscard, onCopy, copyFeedback }) {
  const fieldClass =
    "mt-2 w-full rounded-[2px] border border-stone bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors hover:border-navy/40 focus:border-copper";

  return (
    <div className="mt-4 space-y-6 border border-stone bg-white/60 p-6 sm:p-8">
      <p className="text-sm leading-relaxed text-muted">
        Suggestions only — nothing has been changed on any article. Edit freely, then copy them into the post editor&rsquo;s SEO fields.
      </p>
      <div>
        <label htmlFor="ai-seo-result-title" className="block text-sm font-medium text-navy">
          Suggested SEO title
        </label>
        <input
          id="ai-seo-result-title"
          type="text"
          maxLength={255}
          value={result.seo_title ?? ""}
          onChange={(event) => onChange({ ...result, seo_title: event.target.value })}
          className={fieldClass}
        />
        <p className="mt-1 text-right text-xs text-muted">{(result.seo_title ?? "").length} / 255 · around 60 is a useful guide</p>
      </div>
      <div>
        <label htmlFor="ai-seo-result-description" className="block text-sm font-medium text-navy">
          Suggested meta description
        </label>
        <textarea
          id="ai-seo-result-description"
          rows={3}
          maxLength={1000}
          value={result.seo_description ?? ""}
          onChange={(event) => onChange({ ...result, seo_description: event.target.value })}
          className={fieldClass}
        />
        <p className="mt-1 text-right text-xs text-muted">{(result.seo_description ?? "").length} / 1000 · around 160 is a useful guide</p>
      </div>
      <ResultActions onDiscard={onDiscard} onCopy={onCopy} copyFeedback={copyFeedback}>
        <span className="text-sm text-muted">Paste these into the article&rsquo;s SEO fields in the post editor.</span>
      </ResultActions>
    </div>
  );
}
