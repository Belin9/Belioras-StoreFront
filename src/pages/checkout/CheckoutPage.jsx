/* Page: Checkout - CheckoutPage */
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Lock, MessageCircle, ShoppingBag } from "lucide-react";

import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import PageShell from "../../components/layout/PageShell";
import { useCustomerAuth } from "@/context/auth/useAuthRealm";
import { useCart } from "../../context/CartContext";
import { useContentVersion } from "../../context/ContentContext";
import { useLanguage } from "../../context/LanguageContext";
import { useToast } from "../../context/ToastContext";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useScopedStorage } from "../../hooks/useScopedStorage";
import { PAYMENTS_OFF_MESSAGE, paymentsOpen, placeOrder as payAndPlace } from "../../services/sales/checkoutApi";
import { whatsappHref } from "../../components/layout/chat/chatApi";
import { PAYMENT_METHODS, getPaymentConfig } from "../../services/sales/paymentsApi";
import { cn } from "../../utils/cn";
import { formatCurrency } from "../../utils/formatCurrency";
import { getProducts } from "../../services/catalog/productsApi";
import { getSettings } from "../../services/content/settingsApi";
import { computeTotals, nonReturnableItems } from "../../utils/checkout";
import DeliveryForm from "./sections/DeliveryForm";
import OrderSummary from "./sections/OrderSummary";

export default function CheckoutPage() {

  const navigate = useNavigate();
  const { toast } = useToast();
  const { locale } = useLanguage();
  const { user } = useCustomerAuth();
  const { items, clear } = useCart();

  const version = useContentVersion();

  const { data: settings } = useAsyncData(getSettings, [version]);
  const { data: catalog } = useAsyncData(getProducts, []);
  const { data: payments } = useAsyncData(getPaymentConfig, []);
  const onStripe = payments?.provider === "stripe";
  // Known to have no way to pay (no Stripe, no test stand-in): say so up front
  // rather than let the shopper fill the form for an order that can't be placed.
  const paymentsOff = Boolean(payments) && !paymentsOpen(payments);
  const [savedAddresses] = useScopedStorage("belioras:addresses", [], user?.id);

  const [coupon, setCoupon] = useState(null);
  const [method, setMethod] = useState("card");
  const [placing, setPlacing] = useState(false);

  const defaultAddress = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: user?.name ?? defaultAddress?.recipient ?? "",
      email: user?.email ?? "",
      phone: user?.phone ?? "",
      line1: defaultAddress?.line1 ?? "",
      city: defaultAddress?.city ?? "",
      postcode: defaultAddress?.postcode ?? "",
      country: defaultAddress?.country ?? "Germany",
    },
  });

  // useWatch subscribes just to these fields, and unlike watch() it is safe
  // for the React Compiler to memoise around.
  const [country, email] = useWatch({ control, name: ["country", "email"] });

  const totals = computeTotals({ items, country, coupon, settings });

  const nonReturnable = nonReturnableItems(items, catalog ?? []);

  const useSaved = (address) => {
    setValue("name", address.recipient ?? "", { shouldValidate: true });
    setValue("line1", address.line1 ?? "", { shouldValidate: true });
    setValue("city", address.city ?? "", { shouldValidate: true });
    setValue("postcode", address.postcode ?? "", { shouldValidate: true });
    setValue("country", address.country ?? "", { shouldValidate: true });
  };

  const placeOrder = async (values) => {
    if (!totals.shippable) {
      toast(`We don't ship to ${values.country} yet. Choose one of the countries listed.`, "error");
      return;
    }
    setPlacing(true);
    try {

      const result = await payAndPlace({
        userId: user?.id ?? null,
        email: values.email.trim().toLowerCase(),
        name: values.name.trim(),
        phone: values.phone?.trim() || null,
        items: items.map((i) => ({
          productId: i.id,
          slug: i.slug,
          name: i.name,
          // Kept on the order, so it still shows the piece it sold if the
          // product is later re-photographed, unpublished or deleted.
          image: i.image ?? null,
          price: i.price,
          quantity: i.quantity,
          size: i.size ?? null,
          color: i.color ?? null,
        })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        tax: totals.tax,
        total: totals.total,
        couponCode: coupon?.code ?? null,
        country: values.country,
        shippingAddress: [values.line1, values.city, values.postcode, values.country]
          .filter(Boolean)
          .join(", "),
      }, { method });

      // On its way to Stripe: the bag stays until the payment is confirmed,
      // and the button stays busy while the browser leaves.
      if (result.redirecting) return;

      const { order } = result;
      clear();
      toast(`Payment received. Order ${order.id} is confirmed.`, "success");

      // Signed in, they can follow it in their account; a guest gets the
      // reference on a confirmation page, since it is the only way they will
      // find this order again.
      navigate(user ? `/account/orders/${order.id}` : `/checkout/confirmed/${order.id}`, {
        replace: true,
        state: { email: order.email },
      });
      setPlacing(false);
    } catch (err) {
      toast(err.message ?? "Could not place that order.", "error");
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <PageShell eyebrow="Checkout" title="Your bag is empty" width="wide">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          description="Add a piece to your bag and it will appear here."
          action={{ label: "Browse the collection", to: "/shop" }}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      eyebrow="Checkout"
      title="Complete your order"
      intro="Delivery details, then payment. Your order is confirmed the moment payment succeeds."
      width="wide"
    >
      <form
        onSubmit={handleSubmit(placeOrder)}
        className="grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-12"
      >
        <div className="space-y-6">
          <DeliveryForm
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors}
            savedAddresses={savedAddresses}
            onUseSaved={useSaved}
            signedIn={Boolean(user)}
          />

          <section aria-labelledby="payment-heading" className="border border-umber-50 bg-ivory-50 p-6">
            <h2 id="payment-heading" className="font-display text-xl tracking-wide text-espresso">Payment</h2>
            {paymentsOff ? (
              <PaymentsOff whatsapp={settings?.contact?.whatsapp} items={items} />
            ) : onStripe ? (
              <p className="mt-3 text-[14px] leading-relaxed text-espresso">
                Card, Apple Pay, Google Pay, PayPal or Klarna — you choose on the next page.
              </p>
            ) : (
            <div role="radiogroup" aria-label="Payment method" className="mt-4 grid gap-2 sm:grid-cols-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={method === m.id}
                  onClick={() => setMethod(m.id)}
                  className={cn(
                    "border px-4 py-3 text-left transition-colors",
                    method === m.id ? "border-espresso bg-brown-50/50" : "border-umber-100 hover:border-espresso/50",
                  )}
                >
                  <span className="block text-[14px] text-espresso">{m.label}</span>
                  <span className="block text-[12px] text-espresso-soft">{m.detail}</span>
                </button>
              ))}
            </div>
            )}
            {!paymentsOff && (
            <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-espresso-soft">
              <Lock className="mt-0.5 size-3.5 shrink-0 text-gold-700" aria-hidden="true" />
              {onStripe
                ? `You pay on Stripe's secure page; card details never touch this site.${payments?.testMode ? " Test mode: use a Stripe test card, nothing is charged." : ""}`
                : payments?.simulated
                  ? "Test mode: the payment is simulated and nothing is charged."
                  : "You pay on our payment provider's secure page. Card details never touch this site."}
            </p>
            )}
          </section>

          {/* EU withdrawal rights allow 14 days to change your mind, with a
              lawful exception for hygiene-sealed goods. The exception only
              holds if the customer was told before buying. */}
          {nonReturnable.length > 0 && (
            <section className="border border-umber-50 px-5 py-4">
              <p className="text-[13px] font-medium text-espresso">
                {nonReturnable.length === 1 ? "One piece is" : `${nonReturnable.length} pieces are`}{" "}
                non-returnable
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-espresso-soft">
                {nonReturnable.map((i) => i.name).join(", ")} — hair is sealed for hygiene and
                cannot be returned once opened. Your 14-day right to withdraw applies to
                everything else in this order.
              </p>
            </section>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" size="lg" loading={placing} disabled={paymentsOff}>
              {/* Always euros: that is what the card or PayPal is charged. The
                  summary beside it says so when another currency is shown. */}
              Pay {totals.shippable ? formatCurrency(totals.total, "EUR", locale) : ""} and place order
            </Button>
            <p className="text-[12px] text-espresso-soft">
              By ordering you accept our{" "}
              <a href="/terms-of-service" className="text-gold-700 underline underline-offset-4">
                terms
              </a>{" "}
              and{" "}
              <a href="/return-and-refund-policy" className="text-gold-700 underline underline-offset-4">
                returns policy
              </a>
              .
            </p>
          </div>
        </div>

        <OrderSummary
          items={items}
          totals={totals}
          coupon={coupon}
          onCoupon={setCoupon}
          customer={{ userId: user?.id, email }}
          disabled={placing}
        />
      </form>
    </PageShell>
  );
}

/** Shown instead of the payment choices while the shop can't take payments. */
function PaymentsOff({ whatsapp, items }) {
  const bag = items.map((i) => `${i.quantity} × ${i.name}${i.size ? ` (${i.size})` : ""}${i.color ? `, ${i.color}` : ""}`).join("\n");
  const wa = whatsappHref(whatsapp, `Hi Belioras, I'd like to order:\n${bag}`);
  return (
    <div className="mt-3 space-y-3">
      <p className="text-[14px] leading-relaxed text-espresso">{PAYMENTS_OFF_MESSAGE}</p>
      <a
        href={wa ?? "/contact-us"}
        {...(wa && { target: "_blank", rel: "noopener noreferrer" })}
        className="inline-flex items-center gap-2 text-[13px] font-medium text-gold-700 underline underline-offset-4 hover:text-espresso"
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        {wa ? "Order on WhatsApp" : "Contact us to order"}
      </a>
    </div>
  );
}
