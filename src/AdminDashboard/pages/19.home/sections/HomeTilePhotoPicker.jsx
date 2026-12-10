/* Admin Dashboard Page: Home - HomeTilePhotoPicker */
import { useMemo, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";

import Modal from "@/components/common/Modal";
import { cn } from "@/utils/cn";
import { matchesTarget } from "@/utils/menuTargets";

/** Every photo of a piece, lead colour first, without repeats. */
function photosOf(product) {
  const all = [...(product.colorways ?? []).flatMap((w) => w.images ?? []), ...(product.images ?? [])];
  return [...new Set(all.filter((src) => typeof src === "string" && src))];
}

/**
 * Picks a tile's photo from the shop's own pieces. It opens on the pieces the
 * tile leads to; a search or "All pieces" widens it. Choosing a piece shows
 * all of its photos, so another angle can be used.
 */
export default function HomeTilePhotoPicker({ open, tile, target, products, onClose, onChoose }) {
  const [query, setQuery] = useState("");
  const [everything, setEverything] = useState(!target);
  const [product, setProduct] = useState(null);

  const withPhotos = useMemo(() => (products ?? []).filter((p) => photosOf(p).length), [products]);
  const onPage = useMemo(() => (target ? withPhotos.filter((p) => matchesTarget(p, target)) : withPhotos), [withPhotos, target]);

  const q = query.trim().toLowerCase();
  const list = q ? withPhotos.filter((p) => p.name?.toLowerCase().includes(q)) : everything || !onPage.length ? withPhotos : onPage;

  return (
    <Modal open={open} onClose={onClose} title={`Photo for ${tile.name || "this tile"}`} width="max-w-3xl">
      {product ? (
        <div className="space-y-4">
          <button type="button" onClick={() => setProduct(null)} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-espresso-soft transition-colors hover:text-espresso">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            All pieces
          </button>
          <p className="font-display text-xl text-espresso">{product.name}</p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photosOf(product).map((src, i) => (
              <li key={src}>
                <PhotoButton src={src} label={`Use photo ${i + 1} of ${product.name}`} chosen={tile.image === src} onClick={() => onChoose(src)} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block sm:w-72">
              <span className="sr-only">Search pieces</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-espresso-soft" aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search pieces" className="input h-10 w-full pl-9" />
            </label>
            {target && onPage.length > 0 && !q && (
              <div role="radiogroup" aria-label="Which pieces" className="flex gap-1.5">
                {[
                  [false, `On this tile's page (${onPage.length})`],
                  [true, `All pieces (${withPhotos.length})`],
                ].map(([all, label]) => (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={everything === all}
                    onClick={() => setEverything(all)}
                    className={cn(
                      "min-h-9 border px-3 text-[12px] transition-colors",
                      everything === all ? "border-espresso bg-espresso text-ivory-50" : "border-umber-100 bg-ivory-50 text-espresso-soft hover:border-espresso/50 hover:text-espresso",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {!products ? (
            <p className="text-[13px] text-espresso-soft">Loading your pieces…</p>
          ) : list.length === 0 ? (
            <p className="text-[13px] text-espresso-soft">{q ? `No piece is called “${query.trim()}”.` : "No pieces with photos yet. Add some under Products first."}</p>
          ) : (
            <>
              {!q && target && !onPage.length && <p className="text-[12px] text-espresso-soft">Nothing is on this tile's page yet, so here are all your pieces.</p>}
              <ul className="grid max-h-[60dvh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-4">
                {list.map((p) => {
                  const photos = photosOf(p);
                  return (
                    <li key={p.id}>
                      <PhotoButton
                        src={photos[0]}
                        label={photos.length > 1 ? `See the ${photos.length} photos of ${p.name}` : `Use the photo of ${p.name}`}
                        chosen={photos.includes(tile.image)}
                        onClick={() => (photos.length > 1 ? setProduct(p) : onChoose(photos[0]))}
                      />
                      <p className="mt-1.5 truncate text-[12px] text-espresso">{p.name}</p>
                      <p className="text-[11px] text-espresso-soft">{photos.length === 1 ? "1 photo" : `${photos.length} photos`}</p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

function PhotoButton({ src, label, chosen, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "group block w-full overflow-hidden border bg-ivory-200 outline-offset-2 transition-colors",
        chosen ? "border-espresso outline outline-1 outline-espresso" : "border-umber-50 hover:border-espresso/50",
      )}
    >
      <img src={src} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />
    </button>
  );
}
