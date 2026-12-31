"use client";

import { useEffect, useState } from "react";
import { AI_POST_DRAFT_KEY } from "@/lib/admin/ai";
import { slugifyTitle } from "@/lib/admin/pages";
import PostEditor from "./PostEditor";

/**
 * Create-page entry point: picks up an AI-generated draft transferred from
 * the AI assistant (via sessionStorage) and prefills the normal post editor.
 * The transferred content is still an unpublished, unsaved draft — the
 * administrator reviews and saves it through the usual workflow.
 */
export default function PostCreateEntry({ categories = [], abilities = [] }) {
  // One-time read of an AI-transferred draft during initial render.
  const [initialValues] = useState(() => {
    try {
      const raw = sessionStorage.getItem(AI_POST_DRAFT_KEY);
      if (!raw) {
        return null;
      }
      const draft = JSON.parse(raw);

      if (!draft || typeof draft !== "object") {
        return null;
      }

      return {
        title: typeof draft.title === "string" ? draft.title : "",
        slug: typeof draft.slug === "string" && draft.slug ? draft.slug : slugifyTitle(draft.title ?? ""),
        excerpt: typeof draft.excerpt === "string" ? draft.excerpt : "",
        body: typeof draft.body === "string" ? draft.body : "",
        seo_title: typeof draft.seo_title === "string" ? draft.seo_title : "",
        seo_description: typeof draft.seo_description === "string" ? draft.seo_description : "",
      };
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.removeItem(AI_POST_DRAFT_KEY);
    } catch {
      // Storage unavailable; the transferred draft simply does not persist.
    }
  }, []);

  return (
    <PostEditor
      post={null}
      categories={categories}
      abilities={abilities}
      initialValues={initialValues}
    />
  );
}
