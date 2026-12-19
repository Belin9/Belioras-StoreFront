/* Admin Dashboard Page: Bella - BellaQuestions */
import { useState } from "react";
import { Trash2 } from "lucide-react";

import Panel from "@/AdminDashboard/components/Panel";
import { useStaffAuth } from "@/context/auth/useAuthRealm";
import { useToast } from "@/context/ToastContext";
import { useAsyncData } from "@/hooks/useAsyncData";
import { deleteAssistantQuestion, getAssistantQuestions } from "@/services/content/assistantQuestionsApi";
import { cn } from "@/utils/cn";

const FILTERS = [
  { value: "missed", label: "Not answered" },
  { value: "all", label: "All" },
];

const when = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

/**
 * Everything shoppers asked Bella, newest first. The ones she couldn't answer
 * come first: each is a gap in the range, a missing piece of information, or
 * a question worth adding to the FAQ. Only the words are kept.
 */
export default function BellaQuestions() {
  const { toast } = useToast();
  const { canEdit } = useStaffAuth();
  const { data, loading, error, refresh } = useAsyncData(getAssistantQuestions, []);
  const [filter, setFilter] = useState("missed");

  if (loading) return <div className="skeleton h-64 w-full" aria-hidden="true" />;

  if (error) {
    const waiting = error.status === 404;
    return (
      <p className="border-l-2 border-gold-500 bg-gold-500/5 px-4 py-3 text-[13px] text-espresso">
        {waiting ? (
          <>
            <strong className="font-semibold">Waiting on a server update.</strong> Bella is answering shoppers already; their questions
            will appear here once the server keeps them.
          </>
        ) : (
          "The questions couldn't be loaded. Reload the page to try again."
        )}
      </p>
    );
  }

  const all = [...(data ?? [])].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const missed = all.filter((q) => !q.answered);
  const rows = filter === "missed" ? missed : all;

  const remove = async (q) => {
    try {
      await deleteAssistantQuestion(q.id);
      refresh();
    } catch (err) {
      toast(err.message ?? "Could not delete that question.", "error");
    }
  };

  return (
    <Panel title={missed.length ? `${missed.length} not answered` : "Questions"} hint={`${all.length} asked. The newest 200 are kept.`}>
      <div role="radiogroup" aria-label="Which questions" className="mb-4 flex gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "min-h-9 border px-3 text-[12px] transition-colors",
              filter === f.value ? "border-espresso bg-espresso text-ivory-50" : "border-umber-100 text-espresso-soft hover:text-espresso",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-espresso-soft">
          {all.length ? "Bella answered everything she was asked." : "Nobody has asked Bella anything yet."}
        </p>
      ) : (
        <ul className="divide-y divide-umber-50 border border-umber-50 bg-white">
          {rows.map((q) => (
            <li key={q.id} className="flex items-start gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] text-espresso">{q.text}</p>
                <p className="mt-1 text-[11px] text-espresso-soft">
                  <span className={cn("mr-2 inline-block px-1.5 py-0.5", q.answered ? "bg-success/10 text-success" : "bg-gold-500/15 text-gold-800")}>
                    {q.answered ? "Answered" : "Not answered"}
                  </span>
                  {when(q.createdAt)}
                </p>
              </div>
              {canEdit("assistant") && (
                <button type="button" onClick={() => remove(q)} aria-label={`Delete “${q.text}”`} className="flex size-9 items-center justify-center text-espresso-soft transition-colors hover:text-error">
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
