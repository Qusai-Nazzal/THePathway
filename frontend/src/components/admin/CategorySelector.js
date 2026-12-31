"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Accessible multi-category selector used by the Post and Service editors.
 * Selected IDs that no longer exist in the loaded list are shown as
 * removable "unavailable" entries instead of silently disappearing.
 */
export default function CategorySelector({
  categories = [],
  selectedIds = [],
  onToggle,
  error = null,
  errorId = "categories-error",
  emptyText = "No categories exist yet.",
}) {
  const knownIds = new Set(categories.map((category) => category.id));
  const unavailableSelected = selectedIds.filter((id) => !knownIds.has(id));

  return (
    <div>
      <p className="text-sm leading-relaxed text-muted">
        {selectedIds.length === 0
          ? "No categories selected."
          : `${selectedIds.length} selected`}
      </p>

      {unavailableSelected.length > 0 ? (
        <ul className="mt-3 space-y-2" aria-label="Unavailable selected categories">
          {unavailableSelected.map((id) => (
            <li
              key={id}
              className="flex items-center justify-between gap-2 rounded-[2px] border border-warning/50 bg-warning/5 px-3 py-2 text-sm text-navy"
            >
              <span>
                Unavailable category <span className="text-muted">(no longer exists)</span>
              </span>
              <button
                type="button"
                onClick={() => onToggle(id)}
                className="font-medium text-error hover:underline"
                aria-label={`Remove unavailable category ${id}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {categories.length === 0 ? (
        <div className="mt-4 rounded-[2px] border border-dashed border-stone px-4 py-5 text-sm leading-relaxed text-muted">
          <p>{emptyText}</p>
          <Link
            href="/dashboard/categories/create"
            className="mt-2 inline-block font-medium text-navy underline decoration-copper decoration-2 underline-offset-4"
          >
            Create a category
          </Link>
        </div>
      ) : (
        <fieldset className="mt-4">
          <legend className="sr-only">Assign categories</legend>
          <ul className="space-y-2">
            {categories.map((category) => {
              const checked = selectedIds.includes(category.id);
              return (
                <li key={category.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[2px] border px-3 py-2.5 text-sm transition-colors",
                      checked
                        ? "border-copper bg-copper/10 text-navy"
                        : "border-stone bg-white text-navy/80 hover:border-copper/60",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggle(category.id)}
                      aria-describedby={error ? errorId : undefined}
                      className="h-4 w-4 shrink-0 accent-[#172b36]"
                    />
                    <span className="font-medium">{category.name}</span>
                    <span className="ml-auto font-mono text-xs text-muted">/{category.slug}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {error ? (
        <p id={errorId} role="alert" className="mt-3 text-sm text-error">
          {error}
        </p>
      ) : null}

      <Link
        href="/dashboard/categories"
        className="mt-4 inline-block text-sm font-medium text-navy underline decoration-copper decoration-2 underline-offset-4 hover:decoration-navy"
      >
        Manage categories
      </Link>
    </div>
  );
}
