/* Admin Dashboard Page: Product page - product-page */
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";

import { useToast } from "../../../context/ToastContext";
import { useAsyncData } from "../../../hooks/useAsyncData";
import { getSettings, updateSettings } from "../../../services/content/settingsApi";
import { PanelRows } from "@/AdminDashboard/components/Panel";
import SaveBar from "@/AdminDashboard/components/SaveBar";
import { serverKnows } from "@/api/serverFields";
import { ExtraRowsPanel, MAX_EXTRA_ROWS, PolicyRowsPanel, TrustRowPanel } from "./sections/ProductPagePanels";

const ROWS = ["trust", "shipping", "preOrder", "returns", "responsible"];

/** Has the server stored rows of staff's own yet? Until then they are left out of the save. */
const extraReady = (settings) => Array.isArray(settings?.productPage?.extra);

function toFormValues(settings) {
  const page = settings?.productPage ?? {};
  return {
    // Always four slots, so the form has a row for each trust line.
    productTrust: [0, 1, 2, 3].map((i) => ({ icon: page.trust?.[i]?.icon ?? "star", text: page.trust?.[i]?.text ?? "" })),
    // On unless switched off: turning a row off keeps its text for later.
    productShow: Object.fromEntries(ROWS.map((k) => [k, page.show?.[k] !== false])),
    productShipping: page.shipping ?? "",
    productPreOrder: page.preOrder ?? "",
    productReturns: page.returns ?? "",
    productResponsible: page.responsible ?? "",
    productExtra: (Array.isArray(page.extra) ? page.extra : []).map((r) => ({
      title: r.title ?? "",
      icon: r.icon ?? "info",
      text: r.text ?? "",
      show: r.show !== false,
    })),
  };
}

function toPayload(values, withExtra) {
  return {
    productPage: {
      trust: (values.productTrust ?? []).filter((l) => l.text?.trim()).map((l) => ({ icon: l.icon, text: l.text.trim() })),
      shipping: (values.productShipping ?? "").trim(),
      preOrder: (values.productPreOrder ?? "").trim(),
      returns: (values.productReturns ?? "").trim(),
      responsible: (values.productResponsible ?? "").trim(),
      show: { ...(values.productShow ?? {}) },
      ...(withExtra
        ? {
            extra: (values.productExtra ?? [])
              .filter((r) => r.title?.trim() || r.text?.trim())
              .slice(0, MAX_EXTRA_ROWS)
              .map((r) => ({ title: r.title.trim(), icon: r.icon, text: r.text.trim(), show: r.show !== false })),
          }
        : {}),
    },
  };
}

/**
 * Everything under Add to bag on every product page: the trust lines, the
 * standard policy rows (Shipping, Pre-Order, Return & Refund, Responsible
 * Production) and rows staff add themselves. A piece's own Description,
 * Details, Size Guide and Care rows are written on the piece, in Products.
 */
export default function DashProductPage() {
  const { toast } = useToast();
  const { data: settings, loading } = useAsyncData(getSettings, []);
  const ready = extraReady(settings);

  const {
    register,
    setValue,
    watch,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm({ defaultValues: { productExtra: [] } });
  const { fields, append, remove, move } = useFieldArray({ control, name: "productExtra" });

  /* Side Effect */
  useEffect(() => {
    if (settings) reset(toFormValues(settings));
  }, [settings, reset]);

  const onSubmit = async (values) => {
    try {
      const saved = await updateSettings(toPayload(values, ready));
      reset(toFormValues(saved));
      toast(ready || !values.productExtra?.length ? "Product page saved." : "Saved. Your own rows will save once the server is updated.", "success");
    } catch (err) {
      toast(err.message ?? "Could not save the product page.", "error");
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-hidden="true">
        <div className="skeleton h-40 w-full" />
        <div className="skeleton h-40 w-full" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="max-w-[76rem] space-y-6 pb-10">
        {!serverKnows("settings", "productPage") && (
          <p className="border-l-2 border-gold-500 bg-gold-500/5 px-4 py-3 text-[13px] text-espresso">
            <strong className="font-semibold">Waiting on a server update.</strong> The product page shows these texts already, but
            changes here can&rsquo;t be saved until the server stores them.
          </p>
        )}
        <p className="max-w-[70ch] text-[13px] leading-relaxed text-espresso-soft">
          What every product page shows under Add to bag. A piece&rsquo;s own description, details, size guide and care are written on the
          piece itself, in Products.
        </p>
        <PanelRows>
          <TrustRowPanel register={register} watch={watch} setValue={setValue} />
          <PolicyRowsPanel register={register} watch={watch} setValue={setValue} />
          <ExtraRowsPanel register={register} watch={watch} setValue={setValue} fields={fields} append={append} remove={remove} move={move} ready={ready} />
        </PanelRows>
      </div>

      <SaveBar dirty={isDirty} saving={isSubmitting} onDiscard={() => reset()} message="You have unsaved changes." />
    </form>
  );
}
