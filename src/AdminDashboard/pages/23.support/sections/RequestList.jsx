/* Admin Dashboard Page: Customer Care - RequestList */
import { MessageCircle, Sparkles } from "lucide-react";

import { cn } from "@/utils/cn";
import { STATUS_TONE, age, sourceLabel, statusLabel } from "./supportFormat";

/** One line per request: who, what about, where from, how long ago, and its status. */
export default function RequestList({ items, selectedId, onSelect, showStatus }) {
  if (!items.length) {
    return <p className="border border-umber-50 bg-white px-5 py-10 text-center text-[13px] text-espresso-soft">Nothing here.</p>;
  }

  return (
    <ul className="divide-y divide-umber-50 border border-umber-50 bg-white">
      {items.map((r) => {
        const Source = r.source === "contact" ? MessageCircle : Sparkles;
        const active = r.id === selectedId;
        return (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onSelect(r.id)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "block w-full px-4 py-3.5 text-left transition-colors",
                active ? "bg-brown-50/70" : "hover:bg-brown-50/40",
              )}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[14px] font-medium text-espresso">{r.name || r.email || "Customer"}</span>
                <span className="shrink-0 text-[11px] text-espresso-soft">{age(r.createdAt)}</span>
              </span>
              <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-espresso-soft">{r.message}</span>
              <span className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-espresso-soft">
                <span className="inline-flex items-center gap-1">
                  <Source className="size-3.5" aria-hidden="true" />
                  {sourceLabel(r.source)}
                </span>
                {r.orderNumber && <span>· Order {r.orderNumber}</span>}
                {r.assignee?.name && <span>· {r.assignee.name}</span>}
                {showStatus && (
                  <span className={cn("ml-auto px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]", STATUS_TONE[r.status] ?? STATUS_TONE.pending)}>
                    {statusLabel(r.status)}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
