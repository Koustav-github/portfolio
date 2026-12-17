"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { ENQUIRY_FIELDS, ENQUIRY_LIMITS } from "@/lib/enquiry";

const EMAIL = "koustav.2005.manna@gmail.com";

const control =
  "w-full rounded-[3px] border border-line-strong bg-bg px-3.5 py-3 text-base text-fg placeholder:text-fg-faint transition-colors hover:border-fg-faint focus:border-fg";
const labelText = "mb-2 block font-mono text-xs text-fg-mute";

export default function EnquiryForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const sentRef = useRef<HTMLParagraphElement>(null);

  // The form is gone once sent, so move focus to the confirmation.
  useEffect(() => {
    if (status === "sent") sentRef.current?.focus();
  }, [status]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(body?.error ?? "Your message couldn't be sent.");
        setStatus("idle");
        return;
      }
      setStatus("sent");
    } catch {
      setError("Your message couldn't be sent. Check your connection and try again.");
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div className="rounded-[4px] border border-line bg-surface p-6 sm:p-8">
        <Check size={20} className="text-chain2" aria-hidden />
        <p ref={sentRef} tabIndex={-1} className="mt-4 font-display text-2xl text-fg outline-none">
          Message sent.
        </p>
        <p className="mt-3 leading-relaxed text-fg-mute">
          Thanks for the details. I&apos;ll reply to the email address you gave.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="btn btn-ghost mt-6">
          Send another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-[4px] border border-line bg-surface p-6 sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <label>
          <span className={labelText}>Your name</span>
          <input name="name" required maxLength={ENQUIRY_LIMITS.name} autoComplete="name" className={control} />
        </label>
        <label>
          <span className={labelText}>Your email</span>
          <input name="email" type="email" required maxLength={ENQUIRY_LIMITS.email} autoComplete="email" className={control} />
        </label>
      </div>

      <label className="mt-5 block">
        <span className={labelText}>Type of work</span>
        <select name="field" required defaultValue="" className={control} style={{ colorScheme: "dark" }}>
          <option value="" disabled>
            Choose one
          </option>
          {ENQUIRY_FIELDS.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>

      <label className="mt-5 block">
        <span className={labelText}>About the work</span>
        <textarea
          name="message"
          required
          rows={5}
          minLength={ENQUIRY_LIMITS.minMessage}
          maxLength={ENQUIRY_LIMITS.message}
          placeholder="What you need built, your timeline, and your budget if you have one"
          className={`${control} resize-y`}
          data-lenis-prevent
        />
      </label>

      {/* honeypot */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="mt-6">
        <button type="submit" disabled={status === "sending"} className="btn btn-solid disabled:opacity-60">
          {status === "sending" ? "Sending…" : "Send enquiry"}
          <ArrowRight size={15} aria-hidden />
        </button>
        <p role="alert" className="mt-4 text-sm leading-relaxed text-fg empty:hidden">
          {error && (
            <>
              {error} You can also email{" "}
              <a href={`mailto:${EMAIL}`} className="break-all underline underline-offset-4">
                {EMAIL}
              </a>
              .
            </>
          )}
        </p>
      </div>
    </form>
  );
}
