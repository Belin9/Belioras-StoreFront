/* Payments */
import { http } from "@/api/client";
import { resourcePath, routes } from "@/api/routes";
import { getState } from "../store/contentStore";

/**
 * Payments are taken on the server's side: with Stripe connected the shopper
 * pays on Stripe's page; without it (development only) the server's stand-in
 * charges at once. Refunds go through the order's refund on the server. What
 * stays here is how the server takes payments (`getPaymentConfig`), the
 * methods the stand-in offers, and `paymentsFor`, which the refund dialog
 * reads from the transactions the dashboard loaded.
 */

let config = null;

/**
 * How this server takes payments: `{ provider: "stripe" | null, simulated, testMode }`.
 * Asked once per page load.
 */
export function getPaymentConfig() {
  config ??= http
    .get(resourcePath(routes.orders.paymentConfig, "customer"), { realm: "customer" })
    .catch((err) => {
      config = null;
      throw err;
    });
  return config;
}

/** The stand-in's choices. On Stripe the shopper picks on Stripe's page. */
export const PAYMENT_METHODS = [
  { id: "card", label: "Card", provider: "stripe", detail: "Visa, Mastercard, American Express" },
  { id: "paypal", label: "PayPal", provider: "paypal", detail: "Pay with your PayPal account" },
];

const round = (n) => Math.round(n * 100) / 100;

/** Money already taken for an order, and already given back. */
export function paymentsFor(orderId) {
  const txns = getState("transactions").items.filter((t) => t.orderId === orderId && t.status === "succeeded");
  const charges = txns.filter((t) => t.type === "charge");
  const charged = round(charges.reduce((s, t) => s + t.amount, 0));
  const refunded = round(txns.filter((t) => t.type === "refund").reduce((s, t) => s + t.amount, 0));
  return { charges, charged, refunded, refundable: round(Math.max(0, charged - refunded)) };
}
