/* Customer Care: requests customers send, and the team's work on them */
import { http } from "@/api/client";
import { resourcePath, routes } from "@/api/routes";
import { sendMessage } from "../content/contactApi";
import { audited } from "../auth/audited";

/**
 * A request is what a customer sends when they want a person: from Bella's
 * "Speak to Customer Care" form or the contact page. The server stores it,
 * emails support@belioras.com, and the team works it in Dashboard › Customer
 * Care: Pending → Being handled → Resolved, or Escalated to management.
 *
 * Until the server has `support/requests` (docs/16-customer-care-handover.md),
 * a request goes through the contact form endpoint, which already stores
 * messages, and the dashboard lists those contact messages read-only. Nothing
 * a customer sends is lost in between.
 */

export const STATUSES = [
  { id: "pending", label: "Pending" },
  { id: "handling", label: "Being handled" },
  { id: "resolved", label: "Resolved" },
  { id: "escalated", label: "Escalated" },
];

const MAX_MESSAGE = 2000;
const MAX_TURNS = 20;

const missing = (err) => err?.status === 404 || err?.status === 405;

/** The conversation with Bella as plain lines, newest last, so the team reads it as it happened. */
export function cleanTranscript(messages, botName = "Bella") {
  return (Array.isArray(messages) ? messages : [])
    .filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role === "user" ? "customer" : "assistant", name: m.role === "user" ? "Customer" : botName, text: m.content.trim().slice(0, 1000) }));
}

function asContactMessage({ name, email, orderNumber, message, transcript, page }) {
  const lines = [message.trim()];
  if (orderNumber) lines.push("", `Order number: ${orderNumber}`);
  if (page) lines.push(`Sent from: ${page}`);
  if (transcript?.length) {
    lines.push("", "Conversation with Bella:");
    for (const t of transcript) lines.push(`${t.name}: ${t.text}`);
  }
  return { name, email, subject: orderNumber ? "order" : "other", message: lines.join("\n").slice(0, 4000) };
}

/**
 * Sends a request to Customer Care. Resolves with the stored request, or with
 * `{ via: "contact" }` when it went through the contact form endpoint.
 */
export async function createSupportRequest(input) {
  const body = {
    name: String(input?.name ?? "").trim().slice(0, 80),
    email: String(input?.email ?? "").trim().slice(0, 160),
    orderNumber: String(input?.orderNumber ?? "").trim().slice(0, 40) || undefined,
    message: String(input?.message ?? "").trim().slice(0, MAX_MESSAGE),
    transcript: input?.transcript ?? [],
    page: String(input?.page ?? "").slice(0, 200) || undefined,
    source: input?.source ?? "bella",
  };
  try {
    return await http.post(resourcePath(routes.support.requests, "customer"), body, { realm: "customer" });
  } catch (err) {
    if (!missing(err)) throw err;
    await sendMessage(asContactMessage(body));
    return { via: "contact" };
  }
}

/* For the team */

/** A contact message shown as a request, while the server has no requests of its own. */
function fromContact(m) {
  const text = String(m.message ?? "");
  return {
    id: String(m.id ?? m._id ?? m.createdAt),
    // Bella's handover sends through the contact form for now, marked by its conversation.
    source: /\nConversation with Bella:/.test(text) ? "bella" : "contact",
    status: "pending",
    name: m.name ?? "",
    email: m.email ?? "",
    orderNumber: text.match(/^Order number: (.+)$/m)?.[1]?.trim() ?? null,
    subject: m.subject ?? "",
    message: m.message ?? "",
    transcript: [],
    replies: [],
    notes: [],
    assignee: null,
    createdAt: m.createdAt ?? m.created_at ?? null,
    readOnly: true,
  };
}

/**
 * Every request, newest first. `mode` says what the server can do:
 * "full" (support requests), or "contact" (only contact messages, read-only).
 */
export async function listSupportRequests() {
  try {
    const items = await http.get(resourcePath(routes.support.requests, "staff"), { realm: "staff" });
    return { mode: "full", items: Array.isArray(items) ? items : (items?.items ?? []) };
  } catch (err) {
    if (!missing(err)) throw err;
    const messages = await http.get(resourcePath(routes.contactMessages, "staff"), { realm: "staff" });
    const list = Array.isArray(messages) ? messages : (messages?.items ?? []);
    return { mode: "contact", items: list.map(fromContact) };
  }
}

export function getSupportRequest(id) {
  return http.get(resourcePath(routes.support.request, "staff", { id }), { realm: "staff" });
}

const updateSupportRequest$raw = (id, changes) => http.patch(resourcePath(routes.support.request, "staff", { id }), changes, { realm: "staff" });
const replyToSupportRequest$raw = (id, body) => http.post(resourcePath(routes.support.replies, "staff", { id }), { body }, { realm: "staff" });
const addSupportNote$raw = (id, body) => http.post(resourcePath(routes.support.notes, "staff", { id }), { body }, { realm: "staff" });
const escalateSupportRequest$raw = (id, note) => http.post(resourcePath(routes.support.escalate, "staff", { id }), { note }, { realm: "staff" });

/* Recorded in the staff activity log, so the Administrator sees who did what. */
const statusWords = { pending: "Moved a customer request back to pending", handling: "Took a customer request", resolved: "Resolved a customer request" };
export const updateSupportRequest = audited("support", (id, changes) => statusWords[changes?.status] ?? "Updated a customer request", updateSupportRequest$raw);
export const replyToSupportRequest = audited("support", () => "Replied to a customer request", replyToSupportRequest$raw);
export const addSupportNote = audited("support", () => "Added a note to a customer request", addSupportNote$raw);
export const escalateSupportRequest = audited("support", () => "Escalated a customer request to management", escalateSupportRequest$raw);
