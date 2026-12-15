/* Admin Dashboard Page: Activity - EmailOutbox */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";

import { useLanguage } from "@/context/LanguageContext";
import { useAsyncData } from "@/hooks/useAsyncData";
import { useToast } from "@/context/ToastContext";
import StatusChip from "@/components/ui/StatusChip";
import { EMAIL_TYPES, emailConnected, getEmails, retryEmail } from "@/services/notifications/emailsApi";
import DashSelect from "../../../components/DashSelect";
import DashTable from "../../../components/DashTable";
import DashToolbar from "../../../components/DashToolbar";

/**
 * Every email the shop has sent or is about to: the server sends each through
 * ZeptoMail and records whether it went. A failed one says why and can be sent
 * again. Below, the full list of emails the shop sends and what triggers each.
 */
export default function EmailOutbox() {
  const { locale } = useLanguage();
  const [reload, setReload] = useState(0);
  const { data, loading } = useAsyncData(getEmails, [reload]);
  const { toast } = useToast();
  const connected = emailConnected();
  const emails = useMemo(() => data ?? [], [data]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const timeFmt = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }), [locale]);

  const visible = emails.filter((e) => !type || e.type === type);
  const columns = [
    { accessorKey: "createdAt", header: "Queued", cell: ({ getValue }) => <span className="whitespace-nowrap tabular-nums text-espresso-soft">{timeFmt.format(new Date(getValue()))}</span> },
    { id: "type", accessorFn: (e) => EMAIL_TYPES[e.type]?.label ?? e.type, header: "Email", cell: ({ getValue }) => <span className="text-espresso">{getValue()}</span> },
    { accessorKey: "to", header: "To", cell: ({ getValue }) => <span className="text-espresso-soft">{getValue()}</span> },
    {
      accessorKey: "subject",
      header: "Subject",
      cell: ({ row }) => (
        <span className="text-espresso">
          {row.original.subject}
          {row.original.orderId && (
            <Link to={`/dashboard/orders?order=${row.original.orderId}`} className="ml-2 text-[11px] text-gold-800 underline underline-offset-4" onClick={(e) => e.stopPropagation()}>
              {row.original.orderId}
            </Link>
          )}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const e = row.original;
        return (
          <span className="flex flex-col items-start gap-1">
            <StatusChip kind="email" status={e.status} />
            {e.status === "failed" && e.error && <span className="max-w-xs text-[11px] leading-snug text-espresso-soft">{e.error}</span>}
            {e.status === "failed" && (
              <button
                type="button"
                className="text-[11px] font-semibold text-gold-800 underline underline-offset-4 hover:text-espresso"
                onClick={async (ev) => {
                  ev.stopPropagation();
                  try {
                    await retryEmail(e.id);
                    toast(`Sending to ${e.to} again.`, "success");
                    setReload((n) => n + 1);
                  } catch (err) {
                    toast(err.message ?? "Could not send it again.", "error");
                  }
                }}
              >
                Send again
              </button>
            )}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      {connected === false && (
        <p className="flex items-start gap-3 border border-umber-100 bg-ivory-50 px-4 py-3 text-[13px] leading-relaxed text-espresso-soft">
          <Mail className="mt-0.5 size-4 shrink-0 text-gold-700" aria-hidden="true" />
          Email isn&rsquo;t connected on the server, so emails below are waiting. Once its ZeptoMail token is set they go out
          from a Belioras address, oldest first.
        </p>
      )}

      <DashToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search recipient or subject"
        filters={
          <DashSelect
            label="Email"
            value={type}
            onChange={setType}
            options={[{ value: "", label: "Every email" }, ...Object.entries(EMAIL_TYPES).map(([value, t]) => ({ value, label: t.label }))]}
          />
        }
      />

      <DashTable
        tableId="email-outbox"
        columns={columns}
        data={visible}
        loading={loading}
        globalFilter={query}
        initialSorting={[{ id: "createdAt", desc: true }]}
        unit={visible.length === 1 ? "email" : "emails"}
        empty={{ icon: Mail, title: emails.length ? "Nothing matches" : "No emails yet", description: "Emails appear here as orders, sign-ups and invitations happen." }}
      />

      <section className="border border-umber-50 bg-ivory-50">
        <h2 className="border-b border-umber-50 px-5 py-4 font-display text-xl text-espresso">Every email the shop sends</h2>
        <ul className="divide-y divide-umber-50">
          {Object.entries(EMAIL_TYPES).map(([id, t]) => (
            <li key={id} className="grid gap-1 px-5 py-3 text-[13px] sm:grid-cols-[14rem_8rem_minmax(0,1fr)] sm:gap-4">
              <span className="text-espresso">{t.label}</span>
              <span className="text-espresso-soft">{t.audience}</span>
              <span className="text-espresso-soft">{t.when}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
