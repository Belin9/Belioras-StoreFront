/* Admin Dashboard Page: Customer Care - supportFormat */
import { STATUSES } from "@/services/support/supportApi";

/** "4 min ago", "3 h ago", "2 days ago", then the date. */
export function age(iso) {
  if (!iso) return "";
  const then = new Date(iso);
  const mins = Math.round((Date.now() - then.getTime()) / 60000);
  if (Number.isNaN(mins)) return "";
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return then.toLocaleDateString("en-IE", { day: "numeric", month: "short", year: "numeric" });
}

export const when = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

export const statusLabel = (id) => STATUSES.find((s) => s.id === id)?.label ?? "Pending";

export const STATUS_TONE = {
  pending: "bg-gold-500/15 text-gold-800",
  handling: "bg-brown-50 text-brown-700",
  resolved: "bg-success/10 text-success",
  escalated: "bg-error/10 text-error",
};

export const sourceLabel = (source) => (source === "contact" ? "Contact form" : "Bella");
