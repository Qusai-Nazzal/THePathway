"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm({ nextPath = "/dashboard", unavailableNotice = false }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState(
    unavailableNotice
      ? "Sign-in is unavailable right now. Please try again shortly."
      : "",
  );
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const errors = {};

    if (!email.trim()) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!password) {
      errors.password = "Please enter your password.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setGeneralError("");
      const first = errors.email ? "login-email" : "login-password";
      document.getElementById(first)?.focus();
      return;
    }

    setFieldErrors({});
    setGeneralError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setPassword("");

        if (response.status === 401) {
          setGeneralError("These credentials do not match our records.");
        } else if (response.status === 429) {
          setGeneralError(
            "Too many sign-in attempts. Please wait a moment and try again.",
          );
        } else if (typeof payload?.error === "string" && payload.error) {
          setGeneralError(payload.error);
        } else {
          setGeneralError(
            "Sign-in is unavailable right now. Please try again shortly.",
          );
        }

        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setPassword("");
      setGeneralError(
        "Sign-in is unavailable right now. Please try again shortly.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputClassName = (hasError) =>
    cn(
      "w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 transition-colors",
      hasError ? "border-error" : "border-stone hover:border-navy/40 focus:border-copper",
    );

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={submitting}>
      {generalError ? (
        <div
          role="alert"
          className="mb-6 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4"
        >
          <h2 className="font-medium text-navy">Sign-in failed</h2>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      <fieldset disabled={submitting} className="space-y-6">
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-navy">
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) {
                setFieldErrors((current) => ({ ...current, email: undefined }));
              }
            }}
            aria-invalid={fieldErrors.email ? "true" : undefined}
            aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
            className={cn(inputClassName(fieldErrors.email), "mt-2")}
          />
          {fieldErrors.email ? (
            <p id="login-email-error" className="mt-2 text-sm leading-relaxed text-error">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="login-password" className="block text-sm font-medium text-navy">
            Password
          </label>
          <div className="relative mt-2">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((current) => ({ ...current, password: undefined }));
                }
              }}
              aria-invalid={fieldErrors.password ? "true" : undefined}
              aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              className={cn(inputClassName(fieldErrors.password), "pr-20")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 inline-flex items-center px-4 text-sm font-medium text-navy/70 transition-colors hover:text-navy"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {fieldErrors.password ? (
            <p id="login-password-error" className="mt-2 text-sm leading-relaxed text-error">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
      </fieldset>
    </form>
  );
}
