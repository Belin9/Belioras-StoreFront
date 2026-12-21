/* Admin Dashboard Page: Customer Care - support */
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";

import Button from "@/components/ui/Button";
import DashTabs from "@/AdminDashboard/components/DashTabs";
import { useAsyncData } from "@/hooks/useAsyncData";
import { STATUSES, getSupportRequest, listSupportRequests } from "@/services/support/supportApi";
import RequestList from "./sections/RequestList";
import RequestView from "./sections/RequestView";

/**
 * Customer Care: what customers send when they want a person, from Bella's
 * handover form or the contact page. Each arrives Pending (and by email to
 * support@belioras.com); the team takes it, replies by email, and resolves it,
 * or escalates it to management. Who did what is in the Activity log.
 *
 * Until the server stores requests, this lists the contact form's messages,
 * read-only, with Reply by email opening the team's own email app.
 */
export default function DashSupport() {
  const { data, loading, error, refresh } = useAsyncData(listSupportRequests, []);
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState("pending");
  const [query, setQuery] = useState("");
  const selectedId = params.get("request");
  const full = data?.mode === "full";

  const all = useMemo(
    () => [...(data?.items ?? [])].sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))),
    [data],
  );
  const q = query.trim().toLowerCase();
  const matching = q
    ? all.filter((r) => [r.name, r.email, r.orderNumber, r.message].some((v) => String(v ?? "").toLowerCase().includes(q)))
    : all;
  const shown = full ? matching.filter((r) => (r.status ?? "pending") === tab) : matching;
  const fromList = all.find((r) => r.id === selectedId) ?? null;

  // The full request (conversation, replies, notes) once the server has them.
  const { data: detail, refresh: refreshDetail } = useAsyncData(
    () => (full && selectedId ? getSupportRequest(selectedId) : Promise.resolve(null)),
    [full, selectedId],
  );
  // The previous request's detail lingers while the next loads: only use a match.
  const selected = full && detail && String(detail.id) === selectedId ? detail : fromList;

  const select = (id) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id) next.set("request", id);
        else next.delete("request");
        return next;
      },
      { replace: true },
    );

  if (loading) return <div className="skeleton h-96 w-full" aria-hidden="true" />;

  if (error) {
    return (
      <div className="border-l-2 border-error bg-error/5 px-4 py-3 text-[13px] text-espresso">
        The requests couldn&rsquo;t be loaded.
        <Button variant="ghost" size="sm" className="ml-3" onClick={() => refresh()}>
          Try again
        </Button>
      </div>
    );
  }

  const tabs = STATUSES.map((s) => ({ value: s.id, label: s.label, count: matching.filter((r) => (r.status ?? "pending") === s.id).length }));

  return (
    <div className="space-y-5">
      {!full && (
        <p className="max-w-4xl border-l-2 border-gold-500 bg-gold-500/5 px-4 py-3 text-[13px] leading-relaxed text-espresso">
          <strong className="font-semibold">Waiting on a server update.</strong> Below are the messages customers sent from Bella and the
          contact page, so nothing is missed. Taking a request, replying from here, resolving and escalating will work once the server is
          updated. For now, use Reply by email to answer from your own email.
        </p>
      )}

      {full && <DashTabs options={tabs} value={tab} onChange={setTab} ariaLabel="Requests by status" />}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        {/* On a phone the list gives way to the open request. */}
        <div className={selected ? "hidden space-y-3 lg:block" : "space-y-3"}>
          <label className="relative block">
            <span className="sr-only">Search requests</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-espresso-soft" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, email or order number"
              className="input h-11 w-full pl-10"
            />
          </label>
          <RequestList items={shown} selectedId={selectedId} onSelect={select} showStatus={full && Boolean(q)} />
        </div>

        <div className={selected ? "" : "hidden lg:block"}>
          {selected ? (
            <RequestView
              key={selected.id}
              request={selected}
              readOnly={!full || selected.readOnly}
              onBack={() => select(null)}
              onChanged={() => {
                refresh();
                refreshDetail();
              }}
            />
          ) : (
            <p className="border border-dashed border-umber-100 px-5 py-16 text-center text-[13px] text-espresso-soft">
              Choose a request to read it and reply.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
