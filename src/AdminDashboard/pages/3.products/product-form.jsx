/* Admin Dashboard Page: Products - product-form */
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useProductDraft } from "@/context/ProductDraftContext";
import { useToast } from "@/context/ToastContext";
import { useAsyncData } from "@/hooks/useAsyncData";
import { getStaffCategories } from "@/services/catalog/categoriesApi";
import { ensureAsShownColor, getStaffColors } from "@/services/catalog/colorsApi";
import { familyOptionsFrom } from "@/AdminDashboard/lib/catalogOptions";
import { AS_SHOWN_ID } from "@/utils/productColors";
import { getModels } from "@/services/catalog/modelsApi";
import { getTaxonomy } from "@/services/catalog/navigationApi";
import { createProduct, getProduct, updateProduct } from "@/services/catalog/productsApi";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ProductFormCategory from "./sections/productForm/ProductFormCategory";
import ProductFormEssentials from "./sections/productForm/ProductFormEssentials";
import ProductFormLabels from "./sections/productForm/ProductFormLabels";
import ProductFormPhotos from "./sections/productForm/ProductFormPhotos";
import ProductFormMore from "./sections/productForm/ProductFormMore";
import ProductFormPublishPrice from "./sections/productForm/ProductFormPublishPrice";
import SaveBar from "./sections/productForm/ProductFormSaveBar";
import FormSkeleton from "./sections/productForm/ProductFormSkeleton";
import ProductFormCare from "./sections/productForm/ProductFormCare";
import ProductFormDetails from "./sections/productForm/ProductFormDetails";
import ProductFormModel from "./sections/productForm/ProductFormModel";
import ProductFormSafety from "./sections/productForm/ProductFormSafety";
import ProductFormVariants from "./sections/productForm/ProductFormVariants";
import { useProductDraftSync } from "./sections/productForm/useProductFormDraftSync";
import { useDuplicateSource } from "./sections/productForm/useDuplicateSource";
import { EMPTY_VALUES, toFormModel, toPayload, validateProduct } from "./sections/productForm/productFormPayload";

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();
  const draft = useProductDraft();

  // Bumped after a colour or category is created from inside the form.
  const [revision, setRevision] = useState(0);
  const { data: existing, loading } = useAsyncData(() => (isEdit ? getProduct(id, { includeDrafts: true }) : Promise.resolve(null)), [id]);
  const { data: categories } = useAsyncData(getStaffCategories, [revision]);
  const { data: colors } = useAsyncData(getStaffColors, [revision]);
  const { data: taxonomy } = useAsyncData(getTaxonomy, []);
  const { data: models } = useAsyncData(getModels, []);

  const [photos, setPhotos] = useState([]);
  const [videos, setVideos] = useState({});
  const [colorIds, setColorIds] = useState([]);
  const [stock, setStock] = useState({});
  const [sizes, setSizes] = useState([]);
  const [tags, setTags] = useState([]);
  const [spread, setSpread] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);

  const form = useForm({ defaultValues: EMPTY_VALUES });
  // Every field, re-rendering on change like watch() did, but compiler-safe.
  const values = useWatch({ control: form.control, defaultValue: EMPTY_VALUES });
  const category = (categories ?? []).find((c) => c.id === values.collectionId) ?? null;

  // The Blob serialises to {} and only wastes storage quota, so it is left out.
  const draftPhotos = photos.map(({ id: photoId, url, name, colorId }) => ({ id: photoId, url, name, colorId }));
  const snapshot = JSON.stringify({ values, colorIds, stock, sizes, tags, photos: draftPhotos, videos });

  useProductDraftSync({
    isEdit, existing, draft, reset: form.reset, snapshot, toast,
    setPhotos, setVideos, setColorIds, setStock, setSizes, setTags, setSpread,
  });
  useDuplicateSource({ isEdit, reset: form.reset, setPhotos, setVideos, setColorIds, setStock, setSizes, setTags });

  // Sizes the new category does not offer are dropped rather than kept hidden.
  // Subcategory tags of the old category are dropped on save (toPayload).
  const chooseCategory = (next) => {
    form.setValue("collectionId", next.id, { shouldDirty: true });
    setSizes((prev) => (next.sizes ?? []).filter((s) => prev.includes(s)));
  };

  const save = (status) =>
    form.handleSubmit(
      async (formValues) => {
        try {
          // Colour is optional. Without one, the piece is filed under the
          // hidden "As shown" colour, with every photo and the no-colour stock row.
          let saveColorIds = colorIds;
          let savePhotos = photos;
          let saveStock = stock;
          let saveVideos = videos;
          if (!colorIds.some((c) => c !== AS_SHOWN_ID)) {
            const asShown = await ensureAsShownColor(familyOptionsFrom(taxonomy));
            saveColorIds = [asShown.id];
            savePhotos = photos.map((p) => ({ ...p, colorId: asShown.id }));
            if (asShown.id !== AS_SHOWN_ID) saveStock = { ...stock, [asShown.id]: stock[AS_SHOWN_ID] ?? {} };
            if (asShown.id !== AS_SHOWN_ID && videos[AS_SHOWN_ID]) saveVideos = { ...videos, [asShown.id]: videos[AS_SHOWN_ID] };
          }

          const problem = validateProduct({ status, category, colorIds: saveColorIds, photos: savePhotos });
          if (problem) {
            toast(problem, "error");
            return;
          }
          const payload = toPayload(formValues, { photos: savePhotos, videos: saveVideos, colorIds: saveColorIds, stock: saveStock, sizes, tags, category, status });
          // An edit names what it opened: the version (so someone else's save
          // is not overwritten) and the stock grid (so the server moves only
          // the cells changed here, and a delivery or sale since is kept).
          const saved = isEdit
            ? await updateProduct(id, {
                ...payload,
                ifEditVersion: existing?.editVersion,
                stockBase: existing ? { colorways: toFormModel(existing).stock } : undefined,
              })
            : await createProduct(payload);
          if (!isEdit) draft.clearDraft("new-product");
          toast(status === "active" ? `${saved.name} is live in the shop.` : `${saved.name} saved as a draft.`, "success");
          navigate("/dashboard/products");
        } catch (err) {
          toast(err.message ?? "Could not save that product.", "error");
        }
      },
      () => toast("A few fields need attention before saving.", "error"),
    )();

  const discardDraft = () => {
    draft.clearDraft("new-product");
    form.reset(EMPTY_VALUES);
    [setPhotos, setColorIds, setSizes, setTags].forEach((set) => set([]));
    setVideos({});
    setStock({});
  };

  if (isEdit && loading) return <FormSkeleton />;

  const actions = { isEdit, status: values.status, submitting: form.formState.isSubmitting,
    hasDraft: !isEdit && Boolean(draft.draftFor("new-product")), onDiscardDraft: () => setAskDiscard(true), onSave: save };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <Link to="/dashboard/products" className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-espresso-soft transition-colors hover:text-espresso">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          All products
        </Link>
        <p className="truncate text-[13px] text-espresso-soft">
          {isEdit ? "Editing" : "New piece"}
          {values.name?.trim() && <span className="text-espresso"> · {values.name.trim()}</span>}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <ProductFormEssentials register={form.register} errors={form.formState.errors} />
          <ProductFormPhotos photos={photos} onChange={setPhotos} colors={colors ?? []} colorIds={colorIds} onColorIdsChange={setColorIds} videos={videos} onVideosChange={setVideos} onImageProgress={(p) => draft.updateDraft("new-product", { progress: p })} />
          <ProductFormDetails register={form.register} />
          <ProductFormVariants
            colors={colors ?? []} colorIds={colorIds} onColorIdsChange={setColorIds}
            photos={photos} onPhotosChange={setPhotos} stock={stock} onStockChange={setStock}
            sizes={sizes} onSizesChange={setSizes} category={category} taxonomy={taxonomy ?? {}}
            spread={spread} onColorCreated={() => setRevision((n) => n + 1)}
            register={form.register} reserved={existing?.reservedCells ?? {}}
          />
          <ProductFormModel register={form.register} setValue={form.setValue} getValues={form.getValues} modelId={values.modelId} models={models ?? []} sizes={sizes} taxonomy={taxonomy ?? {}} />
          <ProductFormCare register={form.register} values={values} setValue={form.setValue} />
          {/* Optional extras, folded on a new piece so adding one stays short. */}
          <ProductFormMore values={values}>
            <ProductFormSafety register={form.register} />
          </ProductFormMore>
        </div>

        {/* Stays in view beside a long form. The page scrolls inside <main>,
            below the header, so it sticks to the top of that. */}
        <aside className="min-w-0">
          <div className="space-y-4 lg:sticky lg:top-0">
            <ProductFormPublishPrice actions={actions} register={form.register} errors={form.formState.errors} values={values} setValue={form.setValue} />
            <ProductFormCategory
              categories={categories ?? []} value={values.collectionId} tags={tags}
              onChange={chooseCategory}
              onTagsChange={setTags}
              onCreated={(created) => { setRevision((n) => n + 1); chooseCategory(created); }}
            />
            <ProductFormLabels values={values} setValue={form.setValue} />
          </div>
        </aside>
      </div>

      <SaveBar {...actions} className="lg:hidden" />

      <ConfirmDialog
        open={askDiscard}
        onClose={() => setAskDiscard(false)}
        onConfirm={() => {
          setAskDiscard(false);
          discardDraft();
        }}
        title="Discard this draft?"
        description="Everything typed and uploaded for this new piece is cleared. This cannot be undone."
        confirmLabel="Discard draft"
        cancelLabel="Keep editing"
      />
    </div>
  );
}
