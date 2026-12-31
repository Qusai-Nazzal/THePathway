"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { SETTINGS_SECTIONS, SETTING_KEYS } from "@/lib/admin/settings";
import { useUnsavedChangesGuard } from "./useUnsavedChangesGuard";
import ConfirmDialog from "./ConfirmDialog";

function initialValues(settings) {
  const values = {};
  for (const key of SETTING_KEYS) {
    values[key] = settings?.[key] ?? "";
  }
  return values;
}

export default function SettingsWorkspace({ settings = {} }) {
  const router = useRouter();
  const [values, setValues] = useState(() => initialValues(settings));
  const [baseline, setBaseline] = useState(() => JSON.stringify(initialValues(settings)));
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  const snapshot = useMemo(() => JSON.stringify(values), [values]);
  const isDirty = snapshot !== baseline;
  const { pendingHref, confirmLeave, cancelLeave } = useUnsavedChangesGuard(isDirty);

  function updateField(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((current) => ({ ...current, [key]: undefined }));
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setGeneralError("");
    setNotice("");

    try {
      const payloadSettings = {};
      for (const key of SETTING_KEYS) {
        const trimmed = String(values[key] ?? "").trim();
        payloadSettings[key] = trimmed === "" ? null : trimmed;
      }

      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: payloadSettings }),
      });
      const payload = await response.json().catch(() => null);

      if (response.ok && payload?.success !== false) {
        setBaseline(JSON.stringify(values));
        setFieldErrors({});
        setNotice("Settings saved successfully. The public website has been updated.");
        router.refresh();
        return;
      }

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent("/dashboard/settings")}`);
        return;
      }

      if (response.status === 403) {
        setGeneralError("You do not have permission to manage website settings.");
        return;
      }

      if (response.status === 422 && payload?.errors) {
        const mapped = {};
        for (const [rawKey, messages] of Object.entries(payload.errors)) {
          const key = rawKey.replace(/^settings\./, "");
          mapped[key] = messages;
        }
        setFieldErrors(mapped);
        setGeneralError(payload.message || "Please fix the highlighted fields.");
        const first = Object.keys(mapped)[0];
        if (first) {
          document.getElementById(`setting-${first}`)?.focus();
        }
        return;
      }

      setGeneralError(payload?.message || "Settings could not be saved. Please try again.");
    } catch {
      setGeneralError("The Pathway service is unavailable. Your changes have not been saved — please try again.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = (hasError) =>
    cn(
      "mt-2 w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/60 transition-colors focus:border-copper",
      hasError ? "border-error" : "border-stone hover:border-navy/40",
    );

  return (
    <div>
      {notice ? (
        <div role="status" className="mb-6 rounded-[2px] border border-success/50 bg-success/5 px-5 py-4">
          <p className="font-medium text-navy">{notice}</p>
        </div>
      ) : null}

      {generalError ? (
        <div role="alert" className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4">
          <p className="font-medium text-navy">Could not save settings</p>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      <form onSubmit={handleSave} noValidate aria-busy={saving}>
        <div className="space-y-8">
          {SETTINGS_SECTIONS.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`settings-${section.id}-heading`}
              className="border border-stone bg-white/60 p-6 sm:p-8"
            >
              <h2 id={`settings-${section.id}-heading`} className="font-serif text-2xl text-navy">
                {section.title}
              </h2>
              <p className="mt-2 leading-relaxed text-muted">{section.description}</p>

              <div className="mt-6 space-y-6">
                {section.fields.map((field) => {
                  const error = fieldErrors[field.key]?.[0];
                  const inputId = `setting-${field.key}`;
                  return (
                    <div key={field.key}>
                      <label htmlFor={inputId} className="block text-sm font-medium text-navy">
                        {field.label}
                      </label>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{field.help}</p>
                      {field.type === "textarea" ? (
                        <textarea
                          id={inputId}
                          rows={field.key === "site_description" ? 3 : 4}
                          maxLength={field.max}
                          value={values[field.key]}
                          onChange={(event) => updateField(field.key, event.target.value)}
                          aria-invalid={error ? "true" : undefined}
                          aria-describedby={error ? `${inputId}-error` : `${inputId}-count`}
                          className={inputClass(Boolean(error))}
                        />
                      ) : (
                        <input
                          id={inputId}
                          type={field.type === "email" ? "email" : "text"}
                          maxLength={field.max}
                          value={values[field.key]}
                          onChange={(event) => updateField(field.key, event.target.value)}
                          aria-invalid={error ? "true" : undefined}
                          aria-describedby={error ? `${inputId}-error` : `${inputId}-count`}
                          className={inputClass(Boolean(error))}
                        />
                      )}
                      <div className="mt-1 flex items-baseline justify-between gap-4">
                        {error ? (
                          <p id={`${inputId}-error`} className="text-sm text-error">
                            {error}
                          </p>
                        ) : (
                          <span />
                        )}
                        <p id={`${inputId}-count`} className="text-xs text-muted">
                          {String(values[field.key] ?? "").length} / {field.max}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving || !isDirty}
            className="rounded-[2px] bg-navy px-6 py-3 font-medium text-ivory transition-colors hover:bg-navy-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving settings…" : "Save settings"}
          </button>
          {isDirty ? (
            <span className="text-sm font-medium text-warning">You have unsaved changes</span>
          ) : (
            <span className="text-sm text-muted">All changes saved.</span>
          )}
        </div>
      </form>

      <ConfirmDialog
        open={pendingHref !== null}
        title="Discard changes?"
        description="You have unsaved settings changes. Leaving this page will discard them."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        destructive
        busy={false}
        onConfirm={() => {
          const href = confirmLeave();
          setBaseline(snapshot);
          if (href) {
            router.push(href);
          }
        }}
        onCancel={cancelLeave}
      />
    </div>
  );
}
