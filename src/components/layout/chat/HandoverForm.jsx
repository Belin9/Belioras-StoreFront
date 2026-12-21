/* Layout Component: HandoverForm — passing the conversation to Customer Care */
import { useState } from "react";

import { cleanTranscript, createSupportRequest } from "../../../services/support/supportApi";
import WhatsAppIcon from "./WhatsAppIcon";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Shown in the chat when Bella can't help or the customer asks for a person.
 * It sends their details, their question and the conversation so far to
 * Customer Care, who reply by email, so nobody has to repeat themselves.
 * WhatsApp stays an option only when the shop has a number.
 */
export default function HandoverForm({ messages, botName, defaults, waHref, onSent, onCancel }) {
  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const [form, setForm] = useState({
    name: defaults.name ?? "",
    email: defaults.email ?? "",
    orderNumber: "",
    message: lastQuestion,
  });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problems = {
      name: form.name.trim() ? null : "Please add your name.",
      email: EMAIL.test(form.email.trim()) ? null : "Please add an email we can reply to.",
      message: form.message.trim() ? null : "Please tell us how we can help.",
    };
    setErrors(problems);
    if (Object.values(problems).some(Boolean)) return;

    setSending(true);
    setFailed(false);
    try {
      await createSupportRequest({
        ...form,
        transcript: cleanTranscript(messages, botName),
        page: window.location.pathname,
        source: "bella",
      });
      onSent({ name: form.name.trim(), email: form.email.trim() });
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  const input = "min-h-11 w-full rounded-xl border border-umber-100 bg-white px-3 text-[14px] text-espresso placeholder:text-espresso/40 focus:border-gold-500 focus:outline-none";

  return (
    <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-gold-500/30 bg-white p-4" aria-label="Contact our Customer Care team">
      <div>
        <p className="font-display text-[17px] leading-tight text-espresso">Our Customer Care team</p>
        <p className="mt-1 text-[12px] leading-relaxed text-espresso-soft">Leave your details and we will reply by email within one working day.</p>
      </div>

      <Field label="Your name" error={errors.name}>
        <input value={form.name} onChange={set("name")} autoComplete="name" maxLength={80} className={input} />
      </Field>
      <Field label="Email" error={errors.email}>
        <input type="email" value={form.email} onChange={set("email")} autoComplete="email" maxLength={160} className={input} />
      </Field>
      <Field label="Order number (optional)">
        <input value={form.orderNumber} onChange={set("orderNumber")} maxLength={40} placeholder="If it's about an order" className={input} />
      </Field>
      <Field label="How can we help?" error={errors.message}>
        <textarea value={form.message} onChange={set("message")} rows={3} maxLength={2000} className={`${input} resize-y py-2.5 leading-relaxed`} />
      </Field>

      <p className="text-[11px] leading-relaxed text-espresso-soft">
        We&rsquo;ll share this conversation with our Customer Care team so you don&rsquo;t need to repeat yourself.
      </p>
      {failed && (
        <p role="alert" className="text-[12px] leading-relaxed text-error">
          That didn&rsquo;t go through. Please try again, or write to us from the contact page.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={sending}
          className="min-h-11 rounded-full bg-espresso px-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-400 transition-opacity disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send to Customer Care"}
        </button>
        <button type="button" onClick={onCancel} className="min-h-11 px-3 text-[12px] text-espresso-soft hover:text-espresso">
          Not now
        </button>
      </div>

      {waHref && (
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[12px] text-espresso-soft hover:text-espresso">
          <WhatsAppIcon className="size-4 text-[#25D366]" />
          Or message us on WhatsApp
        </a>
      )}
    </form>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium text-espresso-soft">{label}</span>
      {children}
      {error && <span className="mt-1 block text-[11px] text-error">{error}</span>}
    </label>
  );
}
