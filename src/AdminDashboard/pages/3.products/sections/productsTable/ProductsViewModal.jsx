/* Admin Dashboard Page: Products - ProductsViewModal */
import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, ImageOff, Pencil } from "lucide-react";

import Modal from "@/components/common/Modal";
import Button from "@/components/ui/Button";
import StatusChip from "@/components/ui/StatusChip";
import { sizeLabel } from "@/AdminDashboard/lib/catalogOptions";
import { cn } from "@/utils/cn";
import { filedUnderNames } from "@/utils/productFiling";
import { thresholdFor } from "@/utils/stockLevel";
import { titleCase } from "@/seo/seo";

const LABEL = "text-[10px] font-semibold uppercase tracking-[0.2em] text-espresso-soft";
const TAG = "px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em]";
const TAGS_SHOWN = 6;

/**
 * A piece at a glance: the photo stays in view on the left while the details
 * scroll on the right, and Edit is always one click away in the footer.
 * Read from the live catalogue row, so it is never a stale copy. Remount per
 * product with a `key`.
 */
export default function ViewProductModal({ product, onClose, onEdit, format, categories = [], taxonomy = {} }) {
  return (
    <Modal
      open={Boolean(product)}
      onClose={onClose}
      title={product?.name ?? "Product"}
      width="max-w-5xl"
      bare
      bodyClassName="flex h-[min(92dvh,46rem)] flex-col overflow-hidden max-sm:rounded-t-2xl md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      {product && <ProductView product={product} onEdit={onEdit} format={format} categories={categories} taxonomy={taxonomy} />}
    </Modal>
  );
}

function ProductView({ product, onEdit, format, categories, taxonomy }) {
  const [colorIndex, setColorIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [allTags, setAllTags] = useState(false);
  const [fullText, setFullText] = useState(false);

  // A colour the catalogue has not named yet reads as its id ("deep-black" → "Deep Black").
  const ways = (product.colorways ?? []).map((w) => ({ ...w, name: w.name || titleCase(String(w.colorId ?? "").replace(/-/g, " ")) }));
  const way = ways[colorIndex];
  const photos = way?.images?.length ? way.images : (product.images ?? []);
  const category = categories.find((c) => c.id === product.collectionId);
  // The Subcategory types it is tagged with ("Clutch Bags", "Evening Dresses").
  const filed = filedUnderNames(product, categories).slice(1);
  const shownTags = allTags ? filed : filed.slice(0, TAGS_SHOWN);
  const sizes = (product.sizes ?? []).filter((s) => s && s !== "one-size" && s !== "default");
  const columns = sizes.length ? sizes : ["one-size"];
  const tracked = ways.some((w) => w.stock && Object.keys(w.stock).length);
  const low = thresholdFor(product);
  const off = product.originalPrice > product.price ? Math.round((1 - product.price / product.originalPrice) * 100) : null;
  const longText = (product.description ?? "").length > 320;

  const step = (by) => photos.length > 1 && setPhotoIndex((i) => (i + by + photos.length) % photos.length);

  // Arrow keys flip through the photos while the dialog is open.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const details = [
    product.sku && ["SKU", product.sku],
    ways.length > 0 && ["Colours", ways.length],
    sizes.length > 0 && ["Sizes", sizes.map((s) => sizeLabel(taxonomy, s)).join(" · ")],
    product.updatedAt && ["Last updated", new Date(product.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })],
  ].filter(Boolean);

  return (
    <>
      {/* Gallery: stays put while the details scroll. */}
      <section aria-label="Photos" className="flex h-[38dvh] shrink-0 flex-col bg-ivory-200 md:h-auto md:min-h-0">
        <div className="group relative min-h-0 flex-1">
          {photos[photoIndex] ? (
            <img
              key={photos[photoIndex]}
              src={photos[photoIndex]}
              alt={`${product.name}${way ? ` in ${way.name}` : ""}, photo ${photoIndex + 1}`}
              className="absolute inset-0 size-full object-contain p-4 md:p-6"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[12px] text-espresso-soft">
              <ImageOff className="size-6" strokeWidth={1.25} aria-hidden="true" />
              No photos yet
            </div>
          )}
          {photos.length > 1 && (
            <>
              {[[-1, ChevronLeft, "Previous photo", "left-3"], [1, ChevronRight, "Next photo", "right-3"]].map(([by, Icon, label, side]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => step(by)}
                  aria-label={label}
                  className={cn(
                    "absolute top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-espresso shadow-[0_1px_4px_rgba(43,29,20,0.15)] transition hover:bg-white active:scale-95 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100",
                    side,
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              ))}
              <span className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/90 px-2 py-0.5 text-[11px] tabular-nums text-espresso">
                {photoIndex + 1} / {photos.length}
              </span>
            </>
          )}
        </div>

        {(photos.length > 1 || ways.length > 1) && (
          <div className="space-y-3 border-t border-umber-50/70 bg-ivory-200 px-4 py-3 md:px-6">
            {photos.length > 1 && (
              <div className="-m-1 flex gap-2 overflow-x-auto p-1">
                {photos.map((src, i) => (
                  <button
                    key={src + i}
                    type="button"
                    onClick={() => setPhotoIndex(i)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-pressed={i === photoIndex}
                    className={cn(
                      "w-12 shrink-0 bg-white outline-offset-2 transition",
                      i === photoIndex ? "outline outline-1 outline-espresso" : "opacity-80 hover:opacity-100",
                    )}
                  >
                    <img src={src} alt="" className="aspect-[3/4] w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
            {ways.length > 1 && (
              <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-1.5">
                {ways.map((w, i) => (
                  <button
                    key={w.colorId}
                    type="button"
                    role="radio"
                    aria-checked={i === colorIndex}
                    onClick={() => {
                      setColorIndex(i);
                      setPhotoIndex(0);
                    }}
                    className={cn(
                      "inline-flex min-h-8 items-center gap-2 rounded-full border bg-white py-1 pl-1.5 pr-3 text-[12px] transition-colors",
                      i === colorIndex ? "border-espresso text-espresso" : "border-umber-100 text-espresso-soft hover:text-espresso",
                    )}
                  >
                    <span aria-hidden="true" className="size-4 rounded-full border border-umber-100" style={{ backgroundColor: w.hex ?? "#ccc" }} />
                    {w.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Details: the header and footer hold still, the middle scrolls. */}
      <div className="flex min-h-0 flex-1 flex-col bg-white">
        <header className="border-b border-umber-50 px-6 pb-5 pt-6 pr-16 md:px-8 md:pt-8">
          <p className={LABEL}>
            {category?.name ?? product.collectionId ?? "Uncategorised"}
            {ways.length === 1 && <span className="font-normal normal-case tracking-normal"> · {ways[0].name}</span>}
          </p>
          <h3 className="mt-2 font-display text-[28px] leading-tight text-espresso text-balance">{product.name}</h3>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-xl tabular-nums text-espresso">{format(product.price)}</span>
            {off !== null && (
              <>
                <span className="text-[13px] tabular-nums text-espresso-soft line-through">{format(product.originalPrice)}</span>
                <span className={cn(TAG, "bg-error/10 text-error")}>−{off}%</span>
              </>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <StatusChip status={product.status} kind="product" />
            {product.isNew && <span className={cn(TAG, "bg-gold-500/15 text-gold-800")}>New arrival</span>}
            {product.featured && <span className={cn(TAG, "bg-brown-50 text-brown-700")}>Featured</span>}
            {product.isPreOrder && <span className={cn(TAG, "bg-umber-50 text-espresso")}>Pre-order</span>}
          </div>
        </header>

        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-6 py-6 md:px-8">
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h4 className={LABEL}>Stock</h4>
              <p className="text-[12px] tabular-nums text-espresso-soft">
                <span className="font-semibold text-espresso">{product.stock}</span> in total · low at {low}
              </p>
            </div>
            {tracked ? (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] tabular-nums">
                  <thead>
                    <tr className="border-b border-umber-100 text-[11px] uppercase tracking-[0.12em] text-espresso-soft">
                      <th scope="col" className="py-2 pr-3 text-left font-medium">Colour</th>
                      {columns.map((s) => (
                        <th key={s} scope="col" className="px-2 py-2 text-center font-medium">
                          {sizes.length ? sizeLabel(taxonomy, s) : "Units"}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ways.map((w) => (
                      <tr key={w.colorId} className="border-b border-umber-50 last:border-b-0">
                        <th scope="row" className="whitespace-nowrap py-2.5 pr-3 text-left font-normal text-espresso">
                          <span className="inline-flex items-center gap-2">
                            <span aria-hidden="true" className="size-3 rounded-full border border-umber-100" style={{ backgroundColor: w.hex ?? "#ccc" }} />
                            {w.name}
                          </span>
                        </th>
                        {columns.map((s) => {
                          const n = Number(w.stock?.[s]) || 0;
                          return (
                            <td key={s} className="px-2 py-2.5 text-center">
                              <span
                                className={cn(
                                  "inline-block min-w-8 px-1.5 py-0.5",
                                  n === 0 ? "bg-error/10 text-error" : n <= low ? "bg-gold-500/15 text-gold-800" : "text-espresso",
                                )}
                              >
                                {n}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-[13px] text-espresso-soft">Not yet set per colour and size. Edit the piece to set it.</p>
            )}
          </section>

          {product.description && (
            <section>
              <h4 className={cn(LABEL, "mb-2")}>Description</h4>
              <p className={cn("max-w-prose text-[14px] leading-relaxed text-espresso text-pretty", !fullText && longText && "line-clamp-4")}>
                {product.description}
              </p>
              {longText && (
                <button
                  type="button"
                  onClick={() => setFullText((v) => !v)}
                  aria-expanded={fullText}
                  className="mt-1.5 text-[12px] font-semibold text-gold-800 underline-offset-4 hover:text-espresso hover:underline"
                >
                  {fullText ? "Show less" : "Read more"}
                </button>
              )}
            </section>
          )}

          {filed.length > 0 && (
            <section>
              <h4 className={cn(LABEL, "mb-2.5")}>Filed under</h4>
              <ul className="flex flex-wrap gap-1.5">
                {shownTags.map((name) => (
                  <li key={name} className="border border-umber-100 px-2.5 py-1 text-[12px] text-espresso">
                    {name}
                  </li>
                ))}
                {filed.length > TAGS_SHOWN && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setAllTags((v) => !v)}
                      className="border border-dashed border-umber-100 px-2.5 py-1 text-[12px] text-espresso-soft transition-colors hover:border-espresso hover:text-espresso"
                    >
                      {allTags ? "Show fewer" : `+${filed.length - TAGS_SHOWN} more`}
                    </button>
                  </li>
                )}
              </ul>
            </section>
          )}

          {details.length > 0 && (
            <section>
              <h4 className={cn(LABEL, "mb-2")}>Details</h4>
              <dl className="divide-y divide-umber-50 text-[13px]">
                {details.map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-4 py-2">
                    <dt className="text-espresso-soft">{term}</dt>
                    <dd className="text-right tabular-nums text-espresso">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-umber-50 bg-ivory-50 px-6 py-4 md:px-8">
          <a
            href={`/product/${product.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso-soft transition-colors hover:text-espresso"
          >
            View in shop
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
          <Button icon={Pencil} onClick={() => onEdit(product)} className="bg-espresso text-ivory-50 hover:bg-espresso-600">
            Edit piece
          </Button>
        </footer>
      </div>
    </>
  );
}
