/* Admin Dashboard Page: Customer Care - RequestView */
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown, Mail } from "lucide-react";

import Button from "@/components/ui/Button";
import { useStaffAuth } from "@/context/auth/useAuthRealm";
import { useToast } from "@/context/ToastContext";
import { addSupportNote, escalateSupportRequest, replyToSupportRequest, updateSupportRequest } from "@/services/support/supportApi";
import { cn } from "@/utils/cn";
import { STATUS_TONE, age, sourceLabel, statusLabel, when } from "./supportFormat";

const MANAGEMENT = "info@belioras.com";

/**
 * One request: who sent it, what they asked, the conversation with Bella
 * before it, and the team's replies and notes, newest last. The actions move
 * it along: take it, reply by email, resolve it, or escalate to management.
 */
export default function RequestView({ request, readOnly, onBack, onChanged }) {
  const { toast } = useToast();
  const { user, canEdit } = useStaffAuth();
  const editable = canEdit("support") && !readOnly;
  const [busy, setBusy] = useState(null);
  const [composer, setComposer] = useState(null); // "reply" | "note" | "escalate"
  const [text, setText] = useState("");

  const run = async (key, action, done) => {
    setBusy(key);
    try {
      await action();
      toast(done, "success");
      setComposer(null);
      setText("");
      onChanged();
    } catch (err) {
      toast(err.message ?? "That didn't work. Please try again.", "error");
    } finally {
      setBusy(null);
    }
  };

  const take = () =>
    run("take", () => updateSupportRequest(request.id, { status: "handling", assigneeId: user?.id }), "It's yours. The request is now being handled.");
  const setStatus = (status, done) => run(status, () => updateSupportRequest(request.id, { status }), done);
  const submit = () => {
    const body = text.trim();
    if (!body) return;
    if (composer === "reply") run("reply", () => replyToSupportRequest(request.id, body), `Reply sent to ${request.email}.`);
    if (composer === "note") run("note", () => addSupportNote(request.id, body), "Note added.");
    if (composer === "escalate") run("escalate", () => escalateSupportRequest(request.id, body), `Escalated. Management has the full request at ${MANAGEMENT}.`);
  };

  const thread = [
    ...(request.replies ?? []).map((r) => ({ ...r, type: "reply" })),
    ...(request.notes ?? []).map((n) => ({ ...n, type: "note" })),
  ].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

  const mailto = `mailto:${request.email}?subject=${encodeURIComponent("Your BELIORAS request")}`;
  const status = request.status ?? "pending";

  return (
    <article className="border border-umber-50 bg-white">
      <header className="border-b border-umber-50 px-5 py-4 sm:px-6">
        {onBack && (
          <button type="button" onClick={onBack} className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-[12px] text-espresso-soft hover:text-espresso lg:hidden">
            <ArrowLeft className="size-4" aria-hidden="true" />
            All requests
          </button>
        )}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-espresso">{request.name || "Customer"}</h2>
            <p className="mt-1 break-all text-[13px] text-espresso-soft">
              <a href={mailto} className="text-gold-700 underline-offset-2 hover:underline">
                {request.email}
              </a>
            </p>
          </div>
          {!readOnly && (
            <span className={cn("px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]", STATUS_TONE[status])}>{statusLabel(status)}</span>
          )}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-[12px] sm:grid-cols-4">
          <Fact label="From">{sourceLabel(request.source)}</Fact>
          <Fact label="Received">{when(request.createdAt)}</Fact>
          <Fact label="Order">
            {request.orderNumber ? (
              request.orderId ? (
                <Link to={`/dashboard/orders?order=${encodeURIComponent(request.orderId)}`} className="text-gold-700 underline-offset-2 hover:underline">
                  {request.orderNumber}
                </Link>
              ) : (
                request.orderNumber
              )
            ) : (
              "None given"
            )}
          </Fact>
          {!readOnly && <Fact label="Handled by">{request.assignee?.name ?? "Nobody yet"}</Fact>}
        </dl>
      </header>

      <div className="space-y-6 px-5 py-5 sm:px-6">
        <section>
          <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft">Their message</h3>
          <p className="whitespace-pre-line text-[14px] leading-relaxed text-espresso">{request.message}</p>
          {request.page && <p className="mt-2 text-[12px] text-espresso-soft">Sent from {request.page}</p>}
        </section>

        {request.transcript?.length > 0 && <Transcript lines={request.transcript} />}

        {thread.length > 0 && (
          <section>
            <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft">Replies and notes</h3>
            <ol className="space-y-3">
              {thread.map((t) => (
                <li
                  key={`${t.type}-${t.id ?? t.createdAt}`}
                  className={cn("border-l-2 px-4 py-2.5", t.type === "reply" ? "border-espresso bg-ivory-50" : "border-gold-500 bg-gold-500/5")}
                >
                  <p className="text-[11px] text-espresso-soft">
                    {t.type === "reply" ? "Reply by email" : t.escalation ? "Escalated to management" : "Internal note"} · {t.author?.name ?? "Team"} · {age(t.createdAt)}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-espresso">{t.body}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {readOnly ? (
          <section className="border-t border-umber-50 pt-5">
            <a href={mailto} className="btn btn-md btn-primary inline-flex items-center gap-2">
              <Mail className="size-4" aria-hidden="true" />
              Reply by email
            </a>
            <p className="mt-2 text-[12px] text-espresso-soft">Opens your email app, addressed to {request.email}.</p>
          </section>
        ) : (
          editable && (
            <section className="space-y-4 border-t border-umber-50 pt-5">
              {composer ? (
                <div>
                  <label htmlFor="support-composer" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft">
                    {composer === "reply" ? `Reply to ${request.email}` : composer === "note" ? "Internal note, only the team sees it" : `Why this needs management (sent to ${MANAGEMENT})`}
                  </label>
                  <textarea
                    id="support-composer"
                    rows={composer === "reply" ? 7 : 4}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={4000}
                    placeholder={composer === "reply" ? `Dear ${request.name?.split(" ")[0] || "customer"},` : ""}
                    className="input h-auto w-full resize-y py-3 leading-relaxed"
                    autoFocus
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" loading={busy === composer} disabled={!text.trim()} onClick={submit} variant={composer === "escalate" ? "destructive" : "primary"}>
                      {composer === "reply" ? "Send reply" : composer === "note" ? "Add note" : "Escalate"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setComposer(null); setText(""); }}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(status === "pending" || !request.assignee) && status !== "resolved" && (
                    <Button size="sm" loading={busy === "take"} onClick={take}>
                      Take this request
                    </Button>
                  )}
                  {status !== "resolved" && (
                    <Button size="sm" variant={status === "pending" ? "secondary" : "primary"} onClick={() => setComposer("reply")}>
                      Reply by email
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => setComposer("note")}>
                    Add a note
                  </Button>
                  {status !== "resolved" ? (
                    <Button size="sm" variant="secondary" loading={busy === "resolved"} onClick={() => setStatus("resolved", "Marked resolved.")}>
                      Mark resolved
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" loading={busy === "handling"} onClick={() => setStatus("handling", "Reopened.")}>
                      Reopen
                    </Button>
                  )}
                  {status !== "escalated" && status !== "resolved" && (
                    <Button size="sm" variant="ghost" onClick={() => setComposer("escalate")}>
                      Escalate to management
                    </Button>
                  )}
                </div>
              )}
            </section>
          )
        )}
      </div>
    </article>
  );
}

function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-espresso-soft">{label}</dt>
      <dd className="mt-0.5 truncate text-espresso">{children}</dd>
    </div>
  );
}

/** What they said to Bella before asking for a person, so nobody asks them to repeat it. */
function Transcript({ lines }) {
  const [open, setOpen] = useState(lines.length <= 6);
  return (
    <section>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft hover:text-espresso"
      >
        Conversation with Bella ({lines.length})
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <ol className="space-y-2 border border-umber-50 bg-ivory-50 p-3 sm:p-4">
          {lines.map((l, i) => {
            const mine = l.role === "customer";
            return (
              <li key={i} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed", mine ? "ml-auto rounded-br-md bg-espresso text-ivory-50" : "rounded-bl-md bg-[#efeeec] text-espresso")}>
                {l.text}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
