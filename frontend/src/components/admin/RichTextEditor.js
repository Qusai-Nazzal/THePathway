"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight rich-text editor producing the HTML the Pages API already
 * stores. Uses native browser formatting commands (no new dependency):
 * paragraphs, headings, bold, italic, lists, blockquote and links. Output is
 * sanitised again on the public website by ProseContent.
 *
 * A source view is available for precise/HTML editing and keyboard users who
 * prefer it.
 */
export default function RichTextEditor({
  id = "page-body",
  label = "Page content",
  value = "",
  onChange,
  error,
  describedBy,
}) {
  const editorRef = useRef(null);
  const [sourceMode, setSourceMode] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkOpen, setLinkOpen] = useState(false);
  const linkInputRef = useRef(null);

  // Sync external value (initial load / reset) into the editable area,
  // without fighting the user while they type.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || sourceMode) {
      return;
    }

    if (editor.innerHTML !== value) {
      editor.innerHTML = value;
    }
  }, [value, sourceMode]);

  useEffect(() => {
    if (linkOpen) {
      linkInputRef.current?.focus();
    }
  }, [linkOpen]);

  function exec(command, arg = null) {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    syncFromEditor();
  }

  function syncFromEditor() {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  }

  function applyLink() {
    const url = linkUrl.trim();
    if (!url) {
      return;
    }

    exec("createLink", url);
    setLinkUrl("");
    setLinkOpen(false);
  }

  function handlePaste(event) {
    // Keep pasted formatting minimal and predictable: insert plain text.
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, text);
    syncFromEditor();
  }

  const toolbarButton =
    "rounded-[2px] border border-stone bg-white px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:border-copper hover:bg-copper/10 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Formatting">
        <button
          type="button"
          className={toolbarButton}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("formatBlock", "P")}
        >
          Paragraph
        </button>
        <button
          type="button"
          className={toolbarButton}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("formatBlock", "H2")}
        >
          Heading
        </button>
        <button
          type="button"
          className={toolbarButton}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("formatBlock", "H3")}
        >
          Subheading
        </button>
        <button
          type="button"
          className={toolbarButton}
          aria-label="Bold"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("bold")}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className={toolbarButton}
          aria-label="Italic"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("italic")}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className={toolbarButton}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("insertUnorderedList")}
        >
          Bullet list
        </button>
        <button
          type="button"
          className={toolbarButton}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("insertOrderedList")}
        >
          Numbered list
        </button>
        <button
          type="button"
          className={toolbarButton}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => exec("formatBlock", "BLOCKQUOTE")}
        >
          Quote
        </button>
        <button
          type="button"
          className={toolbarButton}
          aria-expanded={linkOpen}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setLinkOpen((open) => !open)}
        >
          Link
        </button>
        <button
          type="button"
          className={cn(toolbarButton, "ml-auto")}
          aria-pressed={sourceMode}
          onClick={() => setSourceMode((mode) => !mode)}
        >
          {sourceMode ? "Visual editor" : "HTML source"}
        </button>
      </div>

      {linkOpen ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            applyLink();
          }}
        >
          <div className="min-w-56 flex-1">
            <label htmlFor={`${id}-link-url`} className="block text-sm font-medium text-navy">
              Link URL
            </label>
            <input
              ref={linkInputRef}
              id={`${id}-link-url`}
              type="url"
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://example.com"
              className="mt-1 w-full rounded-[2px] border border-stone bg-white px-3 py-2 text-base text-navy focus:border-copper"
            />
          </div>
          <button
            type="submit"
            className="rounded-[2px] bg-navy px-4 py-2 font-medium text-ivory hover:bg-navy-light"
          >
            Add link
          </button>
        </form>
      ) : null}

      {sourceMode ? (
        <textarea
          id={id}
          aria-label={label}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={12}
          spellCheck={false}
          className={cn(
            "mt-3 w-full rounded-[2px] border bg-white px-4 py-3 font-mono text-sm leading-relaxed text-navy",
            error ? "border-error" : "border-stone focus:border-copper",
          )}
        />
      ) : (
        <div
          ref={editorRef}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy}
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromEditor}
          onPaste={handlePaste}
          className={cn(
            "prose-pathway mt-3 min-h-64 w-full rounded-[2px] border bg-white px-4 py-3 focus:border-copper focus:outline-none",
            error ? "border-error" : "border-stone",
          )}
        />
      )}
    </div>
  );
}
