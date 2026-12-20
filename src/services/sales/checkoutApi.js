/* Checkout */
import { createOrder, simulatePayment, startPayment } from "./ordersApi";
import { ApiError } from "@/api/error";
import { getPaymentConfig } from "./paymentsApi";

/**
 * Places an order and pays for it:
 *
 *   1. the server creates the order — priced by the server, waiting for
 *      payment, holding its stock (POST /checkout);
 *   2. the shopper pays on Stripe's page (POST /checkout/:id/pay gives its
 *      address, and the browser leaves for it);
 *   3. Stripe sends them back to /checkout/return, which asks the server to
 *      confirm with Stripe — paid, invoiced, confirmation emailed. Stripe's
 *      webhook confirms it too, should the shopper never come back.
 *
 * Without Stripe (development only) the server's stand-in charges at once and
 * the order comes back paid.
 *
 * Resolves `{ order }` when it is paid here, or `{ redirecting: true }` when
 * the browser is on its way to Stripe.
 */

/** Whether the shop can take a payment: Stripe connected, or the server's test stand-in. */
export function paymentsOpen(config) {
  return config?.provider === "stripe" || Boolean(config?.simulated);
}

export const PAYMENTS_OFF_MESSAGE = "Online payment isn't switched on yet, so this order can't be placed here. Message us and we'll arrange it with you.";

/** What the return page needs to read a guest's order, kept for the trip to Stripe and back. */
export const PENDING_KEY = "belioras:pending-payment";

export async function placeOrder(payload, { method = "card" } = {}) {
  const { provider, simulated } = await getPaymentConfig();
  // No way to pay yet: stop before the order exists, or it would hold its
  // stock while the server refuses the payment.
  if (!paymentsOpen({ provider, simulated })) throw new ApiError(PAYMENTS_OFF_MESSAGE, 503);
  const order = await createOrder(payload);
  if (provider !== "stripe") {
    return { order: await simulatePayment(order.id, { method, email: order.email }) };
  }
  const { url } = await startPayment(order.id, { email: order.email });
  sessionStorage.setItem(PENDING_KEY, JSON.stringify({ orderId: order.id, email: order.email }));
  window.location.assign(url);
  return { redirecting: true };
}
