/* Page: Checkout - PaymentReturn */
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Clock, Loader2 } from "lucide-react";

import Button from "../../components/ui/Button";
import PageShell from "../../components/layout/PageShell";
import { useCustomerAuth } from "@/context/auth/useAuthRealm";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { PENDING_KEY } from "../../services/sales/checkoutApi";
import { cancelMyOrder, confirmPayment } from "../../services/sales/ordersApi";

const TRIES = 10;
const WAIT_MS = 2000;

function pending() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null");
  } catch {
    return null;
  }
}

/**
 * Where Stripe sends the shopper back. Paid: the server confirms it with
 * Stripe (the webhook may still be on its way), the bag empties and the
 * shopper sees their order. Cancelled on Stripe's page: the order is
 * cancelled, so its pieces go back on sale, and the bag is still there to try
 * again. A payment the bank is still clearing gets a note that we will email.
 */
export default function PaymentReturn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useCustomerAuth();
  const { clear } = useCart();
  const [state, setState] = useState("checking");
  const started = useRef(false);

  const orderId = params.get("order");
  const sessionId = params.get("session_id");
  const cancelled = params.get("cancelled") === "1";

  useEffect(() => {
    if (started.current || !orderId) return;
    started.current = true;
    const saved = pending();
    const email = saved?.orderId === orderId ? saved.email : undefined;

    (async () => {
      if (cancelled) {
        try {
          await cancelMyOrder(orderId, { email });
        } catch {
          // Already cancelled, or it lapses on its own within the half hour.
        }
        sessionStorage.removeItem(PENDING_KEY);
        toast("Payment cancelled. Your bag is just as you left it.", "info");
        navigate("/checkout", { replace: true });
        return;
      }

      for (let attempt = 0; attempt < TRIES; attempt += 1) {
        try {
          const { order, payment } = await confirmPayment(orderId, { sessionId, email });
          if (order && order.status !== "to-pay" && order.status !== "cancelled") {
            sessionStorage.removeItem(PENDING_KEY);
            clear();
            toast(`Payment received. Order ${order.id} is confirmed.`, "success");
            navigate(user ? `/account/orders/${order.id}` : `/checkout/confirmed/${order.id}`, { replace: true, state: { email: order.email } });
            return;
          }
          if (order?.status === "cancelled") {
            setState("lapsed");
            return;
          }
          if (payment === "failed") {
            setState("failed");
            return;
          }
        } catch {
          // A guest who came back in another tab has no email to show the order with.
          if (!email && !user) {
            setState("unknown");
            return;
          }
        }
        await new Promise((r) => setTimeout(r, WAIT_MS));
      }
      // Paid with a method the bank clears later (a bank debit), or Stripe is slow.
      sessionStorage.removeItem(PENDING_KEY);
      clear();
      setState("processing");
    })();
  }, [orderId, sessionId, cancelled, clear, navigate, toast, user]);

  if (!orderId) {
    return (
      <PageShell eyebrow="Checkout" title="Nothing to confirm">
        <div className="flex justify-center">
          <Button size="lg" to="/shop">Continue shopping</Button>
        </div>
      </PageShell>
    );
  }

  const copy = {
    checking: { title: "Confirming your payment", text: "One moment while we hear back from the payment provider." },
    processing: {
      title: "Your payment is processing",
      text: `Your bank is still confirming the payment for order ${orderId}. We'll email you as soon as it's through — there's no need to pay again.`,
    },
    failed: { title: "The payment didn't go through", text: "Nothing has been charged. You can go back to your bag and try another payment method." },
    lapsed: {
      title: "This order was cancelled",
      text: `Order ${orderId} wasn't paid in time, so it was cancelled. If you were charged, the money is already on its way back to you.`,
    },
    unknown: {
      title: "Thank you",
      text: `If your payment for order ${orderId} went through, the confirmation is on its way to your email.`,
    },
  }[state];

  return (
    <PageShell eyebrow="Checkout" title={copy.title}>
      <div className="flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center border border-gold-500/40 text-gold-700">
          {state === "checking" ? (
            <Loader2 className="size-5 animate-spin" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Clock className="size-5" strokeWidth={1.5} aria-hidden="true" />
          )}
        </span>
        <p className="mx-auto mt-6 max-w-md text-[15px] leading-relaxed text-espresso-soft" role="status">
          {copy.text}
        </p>
        {state !== "checking" && (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {state === "failed" || state === "lapsed" ? (
              <Button size="lg" to="/checkout">Back to your bag</Button>
            ) : (
              <Button size="lg" to={user ? "/account/orders" : "/order-tracking"}>Track this order</Button>
            )}
            <Button size="lg" variant="secondary" to="/shop">Continue shopping</Button>
          </div>
        )}
      </div>
    </PageShell>
  );
}
