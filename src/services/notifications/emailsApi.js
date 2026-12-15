/* Email Outbox */
import { http } from "@/api/client";
import { resourcePath, routes } from "@/api/routes";
import { getState, setState } from "../store/contentStore";

/**
 * Every email Belioras sends, in one place: the server's outbox.
 *
 * Every flow that emails — orders, accounts, the newsletter, the contact form
 * — queues its message on the server, which sends it through ZeptoMail from a
 * Belioras address and records how it went: queued → sent, or failed (retried
 * on its own a few times, then by hand from the outbox). Without a ZeptoMail
 * token on the server nothing is sent and emails wait as queued.
 *
 * The server sends; the payment provider does not. Its own receipt is
 * switched off so a customer gets one Belioras email, not two.
 */

export { EMAIL_STATUS } from "@/utils/emailStatus";

/** Whether the server can send email, as it last said. Null until asked. */
export function emailConnected() {
  return getState("emails").connected ?? null;
}

export const EMAIL_TYPES = {
  "order-confirmation": { label: "Order confirmation", audience: "Customer", when: "Payment succeeded (payment provider webhook). Includes the invoice." },
  "payment-failed": { label: "Payment failed", audience: "Customer", when: "The payment provider reports a failed or expired payment." },
  "order-shipped": { label: "Order shipped", audience: "Customer", when: "Staff mark an order shipped. Includes the carrier and tracking." },
  "order-delivered": { label: "Order delivered", audience: "Customer", when: "The order is marked delivered. Invites a review." },
  "order-cancelled": { label: "Order cancelled", audience: "Customer", when: "An order is cancelled, by the customer or by staff." },
  refund: { label: "Refund", audience: "Customer", when: "A refund is made. Includes the credit note." },
  welcome: { label: "Welcome", audience: "Customer", when: "A customer creates an account." },
  "password-reset": { label: "Password reset", audience: "Customer or staff", when: "Someone asks to reset their password." },
  "newsletter-confirm": { label: "Confirm your subscription", audience: "Subscriber", when: "Someone signs up to the Letter (double opt-in)." },
  "newsletter-welcome": { label: "Newsletter welcome", audience: "Subscriber", when: "A subscription is confirmed. Carries the welcome code." },
  campaign: { label: "Newsletter campaign", audience: "Subscribers", when: "A campaign is sent." },
  "contact-received": { label: "Contact message", audience: "Client care", when: "A shopper writes through the contact form." },
};

/**
 * The outbox, newest first. Mirrored locally so an order's own timeline
 * (`emailsForOrder`) can answer synchronously once the dashboard has loaded it;
 * if the server cannot be reached, the last mirror shows.
 */
export async function getEmails() {
  try {
    const [items, status] = await Promise.all([
      http.get(resourcePath(routes.emails, "staff"), { realm: "staff" }),
      http.get(resourcePath(routes.emailStatus, "staff"), { realm: "staff" }).catch(() => null),
    ]);
    setState("emails", (state) => ({ ...state, items, connected: status?.connected ?? state.connected ?? null }), { silent: true });
  } catch {
    // Unreachable: show the last list this browser saw.
  }
  return getState("emails").items.map((e) => ({ ...e }));
}

/** One order's emails, oldest first — for the order's own timeline. */
export function emailsForOrder(orderId) {
  return getState("emails").items.filter((e) => e.orderId === orderId).slice().reverse();
}

/** Sends a failed email again. */
export function retryEmail(id) {
  return http.post(resourcePath(routes.emailRetry, "staff", { id }), undefined, { realm: "staff" });
}
