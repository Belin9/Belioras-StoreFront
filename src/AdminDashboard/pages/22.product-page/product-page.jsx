/* Admin Dashboard Page: Product page - product-page */
import { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";

import { useToast } from "../../../context/ToastContext";
import { useAsyncData } from "../../../hooks/useAsyncData";
import { getSettings, updateSettings } from "../../../services/content/settingsApi";
import { PanelRows } from "@/AdminDashboard/components/Panel";
import SaveBar from "@/AdminDashboard/components/SaveBar";
import { serverKnows } from "@/api/serverFields";
import { MAX_TRUST, RowsPanel, TrustRowPanel } from "./sections/ProductPagePanels";
import { MAX_ROWS, hasRows, legacyFrom, rowsFrom } from "@/utils/productPageRows";

function toFormValues(settings) {
  const page = settings?.productPage ?? {};
  return {
    productTrust: (page.trust ?? []).slice(0, MAX_TRUST).map((l) => ({ icon: l?.icon ?? "star", text: l?.text ?? "" })),
    // On unless switched off: turning the lines off keeps them for later.
    productShow: { trust: page.show?.trust !== false },
    productRows: rowsFrom(page),
  };
}

function toPayload(values, withRows, stored) {
  const rows = (values.productRows ?? [])
    .filter((r) => r.title?.trim() || r.text?.trim())
    .slice(0, MAX_ROWS)
    .map((r) => ({ id: r.id, kind: r.kind, title: r.title.trim(), icon: r.icon, text: r.text.trim(), show: r.show !== false }));
  const legacy = legacyFrom(rows, stored);
  return {
    productPage: {
      trust: (values.productTrust ?? []).filter((l) => l.text?.trim()).map((l) => ({ icon: l.icon, text: l.text.trim() })),
      shipping: legacy.shipping,
      preOrder: legacy.preOrder,
      returns: legacy.returns,
      responsible: legacy.responsible,
      show: { trust: values.productShow?.trust !== false, ...legacy.show },
      // The ordered list only once the server stores it: it refuses keys it doesn't know.
      ...(withRows ? { rows } : {}),
    },
  };
}

/** Rows added, deleted, renamed, re-iconned or moved, compared with what is stored. */
function reshaped(rows, page) {
  const shape = (list) => JSON.stringify((list ?? []).map((r) => [r.id, r.title.trim(), r.icon]));
  return shape(rows) !== shape(rowsFrom(page));
}

/**
 * Everything under Add to bag on every product page: the trust lines and
 * the rows (Shipping, Pre-Order, Return & Refund, Responsible Production and
 * any staff add), each added, renamed, reordered and deleted here. A
 * piece's own Description, Details, Size Guide and Care rows are written on
 * the piece, in Products.
 */
export default function DashProductPage() {
  const { toast } = useToast();
  const { data: settings, loading } = useAsyncData(getSettings, []);
  const ready = hasRows(settings?.productPage);

  const {
    register,
    setValue,
    watch,
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm({ defaultValues: { productRows: [], productTrust: [] } });
  const rowsField = useFieldArray({ control, name: "productRows" });
  const trustField = useFieldArray({ control, name: "productTrust" });

  /* Side Effect */
  useEffect(() => {
    if (settings) reset(toFormValues(settings));
  }, [settings, reset]);

  const onSubmit = async (values) => {
    try {
      const saved = await updateSettings(toPayload(values, ready, settings?.productPage));
      if (ready || !reshaped(values.productRows, saved?.productPage)) {
        reset(toFormValues(saved));
        toast("Product page saved.", "success");
      } else {
        // Kept on screen so nothing typed is lost, though it can't be stored yet.
        reset(values);
        toast("Texts saved. New rows, names, order and deletions will save once the server is updated.", "success");
      }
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
          <TrustRowPanel register={register} watch={watch} setValue={setValue} {...trustField} />
          <RowsPanel register={register} watch={watch} setValue={setValue} {...rowsField} ready={ready} />
        </PanelRows>
      </div>

      <SaveBar dirty={isDirty} saving={isSubmitting} onDiscard={() => reset()} message="You have unsaved changes." />
    </form>
  );
}
