"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

type Status = { kind: "idle" | "sending" | "ok" | "error"; message?: string };

const field =
  "w-full rounded-xl border border-line bg-white/[0.03] px-4 py-3 text-base text-fg placeholder:text-faint transition-colors focus:border-electric/70 focus:outline-none";

export function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        form.reset();
        setStatus({ kind: "ok", message: "Message sent. I'll reply as soon as I can." });
      } else {
        setStatus({ kind: "error", message: json.error || "The message could not be sent. Please email me directly instead." });
      }
    } catch {
      setStatus({ kind: "error", message: "Network error. Please email me directly instead." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm text-dim">
          Name
          <input name="name" required maxLength={100} autoComplete="name" placeholder="Your name" className={cn(field, "mt-1.5")} />
        </label>
        <label className="block text-sm text-dim">
          Email
          <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@company.com" className={cn(field, "mt-1.5")} />
        </label>
      </div>
      <label className="block text-sm text-dim">
        Subject
        <input name="subject" required maxLength={150} placeholder="What's it about?" className={cn(field, "mt-1.5")} />
      </label>
      <label className="block text-sm text-dim">
        Message
        <textarea name="message" required rows={5} maxLength={4000} placeholder="Tell me about the project or role" className={cn(field, "mt-1.5 resize-y")} />
      </label>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === "sending"}
          className="inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-white disabled:opacity-60"
        >
          {status.kind === "sending" ? "Sending…" : "Send message"} <Send className="h-4 w-4" aria-hidden="true" />
        </button>
        <p role="status" aria-live="polite" className={cn("text-sm", status.kind === "ok" ? "text-cyan" : "text-red-300")}>
          {status.message}
        </p>
      </div>
    </form>
  );
}
