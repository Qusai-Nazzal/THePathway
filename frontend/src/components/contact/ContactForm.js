"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api/client";
import { submitInquiry } from "@/lib/api/content";

const FIELDS = ["name", "email", "phone", "subject", "message"];

const FIELD_LABELS = {
  name: "Your name",
  email: "Email address",
  phone: "Phone number",
  subject: "Subject",
  message: "Message",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateClient(values) {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = "Please tell us your name.";
  } else if (values.name.trim().length > 255) {
    errors.name = "Please keep your name under 255 characters.";
  }

  if (!values.email.trim()) {
    errors.email = "Please provide your email address.";
  } else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = "Please enter a valid email address, such as name@example.com.";
  } else if (values.email.trim().length > 255) {
    errors.email = "Please keep your email under 255 characters.";
  }

  if (values.phone.trim().length > 50) {
    errors.phone = "Please keep your phone number under 50 characters.";
  }

  if (values.subject.trim().length > 255) {
    errors.subject = "Please keep the subject under 255 characters.";
  }

  if (!values.message.trim()) {
    errors.message = "Please write a short message so we can help.";
  } else if (values.message.trim().length > 5000) {
    errors.message = "Please keep your message under 5,000 characters.";
  }

  return errors;
}

function friendlyServerError(error) {
  if (error instanceof ApiError) {
    if (error.status === 422) {
      return "Please correct the highlighted fields and try again.";
    }

    if (error.status === 429) {
      return "We have received several messages from this connection recently. Please wait a moment, then try again.";
    }

    if (error.status === 0) {
      return "We could not reach the server just now. Please check your connection and try again — your message has not been sent.";
    }

    return "Something went wrong while sending your message. Please try again shortly.";
  }

  return "Something went wrong while sending your message. Please try again shortly.";
}

export default function ContactForm() {
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const successHeadingRef = useRef(null);

  useEffect(() => {
    if (submitted) {
      requestAnimationFrame(() => {
        successHeadingRef.current?.focus();
      });
    }
  }, [submitted]);

  function updateField(event) {
    const { name, value } = event.target;

    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }

      const next = { ...current };
      delete next[name];
      return next;
    });
    setGeneralError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const clientErrors = validateClient(values);

    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      focusFirstError(clientErrors);
      return;
    }

    setFieldErrors({});
    setGeneralError("");
    setSubmitting(true);

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
    };

    if (values.phone.trim()) {
      payload.phone = values.phone.trim();
    }

    if (values.subject.trim()) {
      payload.subject = values.subject.trim();
    }

    try {
      await submitInquiry(payload);
      setSubmitted(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        const serverErrors = {};

        for (const field of FIELDS) {
          const messages = error.errors[field];

          if (Array.isArray(messages) && messages.length > 0) {
            serverErrors[field] = String(messages[0]);
          }
        }

        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors);
          focusFirstError(serverErrors);
        } else {
          setGeneralError(friendlyServerError(error));
        }
      } else {
        setGeneralError(friendlyServerError(error));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function focusFirstError(errors) {
    const firstField = FIELDS.find((field) => errors[field]);

    if (firstField) {
      // Wait for the fieldset to be re-enabled after submission finishes.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.getElementById(`contact-${firstField}`)?.focus();
        });
      });
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border-l-2 border-copper py-2 pl-6 sm:pl-8"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 48 48"
          fill="none"
          className="h-12 w-12 text-copper"
        >
          <path
            d="M7 40 H18 L26 28 L31 32 L41 14"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="square"
          />
          <path
            d="M32 13 H41 V22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="square"
          />
        </svg>
        <h3
          ref={successHeadingRef}
          tabIndex={-1}
          className="mt-5 font-serif text-3xl leading-tight text-navy outline-none"
        >
          Thank you — your message has been received.
        </h3>
        <p className="mt-4 max-w-md leading-relaxed text-muted">
          Thank you for contacting us. A member of our team will respond
          personally. In the meantime, you are welcome to explore our
          services and insights.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button href="/services" variant="secondary">
            Explore our services
          </Button>
          <Button href="/" variant="ghost">
            Return to the homepage
          </Button>
        </div>
      </div>
    );
  }

  const inputClassName = (hasError) =>
    cn(
      "w-full rounded-[2px] border bg-white px-4 py-3 text-base text-navy placeholder:text-muted/70 transition-colors",
      hasError
        ? "border-error"
        : "border-stone hover:border-navy/40 focus:border-copper",
    );

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={submitting}>
      {generalError ? (
        <div
          role="alert"
          className="mb-8 rounded-[2px] border border-error/50 bg-error/5 px-5 py-4"
        >
          <h3 className="font-medium text-navy">Your message was not sent</h3>
          <p className="mt-1 leading-relaxed text-muted">{generalError}</p>
        </div>
      ) : null}

      <fieldset disabled={submitting} className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="block text-sm font-medium text-navy">
              {FIELD_LABELS.name}{" "}
              <span aria-hidden="true" className="text-copper">
                *
              </span>
              <span className="sr-only">(required)</span>
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={255}
              value={values.name}
              onChange={updateField}
              aria-invalid={fieldErrors.name ? "true" : undefined}
              aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
              className={cn(inputClassName(fieldErrors.name), "mt-2")}
            />
            {fieldErrors.name ? (
              <p id="contact-name-error" className="mt-2 text-sm leading-relaxed text-error">
                {fieldErrors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="contact-email" className="block text-sm font-medium text-navy">
              {FIELD_LABELS.email}{" "}
              <span aria-hidden="true" className="text-copper">
                *
              </span>
              <span className="sr-only">(required)</span>
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={255}
              value={values.email}
              onChange={updateField}
              aria-invalid={fieldErrors.email ? "true" : undefined}
              aria-describedby={fieldErrors.email ? "contact-email-error" : undefined}
              className={cn(inputClassName(fieldErrors.email), "mt-2")}
            />
            {fieldErrors.email ? (
              <p id="contact-email-error" className="mt-2 text-sm leading-relaxed text-error">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-phone" className="block text-sm font-medium text-navy">
              {FIELD_LABELS.phone}{" "}
              <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={50}
              value={values.phone}
              onChange={updateField}
              aria-invalid={fieldErrors.phone ? "true" : undefined}
              aria-describedby={fieldErrors.phone ? "contact-phone-error" : undefined}
              className={cn(inputClassName(fieldErrors.phone), "mt-2")}
            />
            {fieldErrors.phone ? (
              <p id="contact-phone-error" className="mt-2 text-sm leading-relaxed text-error">
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="contact-subject" className="block text-sm font-medium text-navy">
              {FIELD_LABELS.subject}{" "}
              <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              autoComplete="off"
              maxLength={255}
              value={values.subject}
              onChange={updateField}
              aria-invalid={fieldErrors.subject ? "true" : undefined}
              aria-describedby={fieldErrors.subject ? "contact-subject-error" : undefined}
              className={cn(inputClassName(fieldErrors.subject), "mt-2")}
            />
            {fieldErrors.subject ? (
              <p id="contact-subject-error" className="mt-2 text-sm leading-relaxed text-error">
                {fieldErrors.subject}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-sm font-medium text-navy">
            {FIELD_LABELS.message}{" "}
            <span aria-hidden="true" className="text-copper">
              *
            </span>
            <span className="sr-only">(required)</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            required
            rows={7}
            maxLength={5000}
            value={values.message}
            onChange={updateField}
            aria-invalid={fieldErrors.message ? "true" : undefined}
            aria-describedby={
              fieldErrors.message
                ? "contact-message-error contact-message-hint"
                : "contact-message-hint"
            }
            className={cn(inputClassName(fieldErrors.message), "mt-2 resize-y")}
          />
          <p id="contact-message-hint" className="mt-2 text-sm text-muted">
            A few sentences is plenty.{" "}
            <span aria-hidden="true">{values.message.trim().length} / 5,000</span>
            <span className="sr-only">({values.message.trim().length} of 5,000 characters)</span>
          </p>
          {fieldErrors.message ? (
            <p id="contact-message-error" className="mt-2 text-sm leading-relaxed text-error">
              {fieldErrors.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-4 pt-2 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
            {submitting ? "Sending…" : "Send your message"}
          </Button>
          <p className="text-sm leading-relaxed text-muted">
            We will respond personally to every inquiry.
          </p>
        </div>
      </fieldset>
    </form>
  );
}
