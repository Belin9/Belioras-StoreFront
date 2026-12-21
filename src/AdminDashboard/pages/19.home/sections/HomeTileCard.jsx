/* Admin Dashboard Page: Home - HomeTileCard */
import { useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ImagePlus, Images, Trash2, Upload } from "lucide-react";

import Field from "@/components/ui/Field";
import PickerField from "@/AdminDashboard/components/PickerField";
import { menuPageOptions } from "@/AdminDashboard/pages/7.mega-menu/sections/megaMenuTree";
import { ACCEPT, uploadImage } from "@/AdminDashboard/lib/imageUpload";
import { useToast } from "@/context/ToastContext";
import { isShopPhoto, leadPhotoFor } from "@/utils/homeTilePhotos";
import HomeTilePhotoPicker from "./HomeTilePhotoPicker";

const PHOTO_ACTION =
  "flex min-h-10 flex-1 items-center justify-center gap-1.5 px-2 text-[12px] font-medium text-ivory-50 transition-colors hover:bg-ivory-50/15 disabled:pointer-events-none disabled:opacity-50";

const ICON_ACTION =
  "flex size-10 items-center justify-center text-espresso-soft transition-colors hover:bg-ivory-500 hover:text-espresso disabled:pointer-events-none disabled:opacity-30";

/**
 * One home page tile, laid out the way the shop shows it: the portrait photo,
 * then its name and tagline, then where it opens. Tiles sit in the same grid
 * as on the home page, so their order reads left to right.
 */
export default function HomeTileCard({ tile, index, total, pages, products, editable, onChange, onMove, onRemove }) {
  const inputRef = useRef(null);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [picking, setPicking] = useState(0); // a changing key remounts the picker fresh
  const page = pages.find((p) => p.url === tile.url);
  const linked = Boolean(page);
  const pageOptions = menuPageOptions(pages);
  // Same rule as the shop (getHomeTiles): a stock photo gives way to a piece's.
  const stockPhoto = Boolean(tile.image && products?.length && !isShopPhoto(tile.image, products));
  const shopShows = stockPhoto && Boolean(leadPhotoFor(page?.target, products, tile.name));
  const label = tile.name || `tile ${index + 1}`;

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadImage(file, { folder: "home" });
      onChange({ image: url });
      toast("Photo added. Save the tiles to show it in the shop.", "success");
    } catch (err) {
      toast(err?.status ? err.message : `${file.name} could not be uploaded. Try a JPEG, PNG or WebP.`, "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <li className="flex flex-col border border-umber-50 bg-white">
      {/* Tile Photo */}
      <div className="relative overflow-hidden bg-ivory-300">
        {tile.image ? (
          <img src={tile.image} alt="" className="aspect-[3/4] w-full object-cover object-top" />
        ) : (
          <button
            type="button"
            disabled={!editable || uploading}
            onClick={() => inputRef.current?.click()}
            className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 border-b border-dashed border-umber-100 text-[13px] text-espresso-soft transition-colors hover:text-espresso disabled:cursor-default"
          >
            <ImagePlus className="size-6" aria-hidden="true" />
            Add a photo
          </button>
        )}

        <span className="absolute left-3 top-3 flex size-8 items-center justify-center rounded-full bg-espresso/85 text-[13px] font-medium text-ivory-50" aria-label={`Position ${index + 1} of ${total}`}>
          {index + 1}
        </span>

        {stockPhoto && (
          <span
            className="absolute right-3 top-3 bg-ivory-50/90 px-2 py-1 text-[11px] font-medium text-gold-800"

          >
            Stock photo
          </span>
        )}

        {uploading && <span className="absolute inset-0 flex items-center justify-center bg-ivory-50/80 text-[13px] text-espresso">Uploading…</span>}

        {editable && (
          <div className="absolute inset-x-0 bottom-0 flex divide-x divide-ivory-50/20 bg-espresso/80 backdrop-blur-[2px]">
            <button type="button" className={PHOTO_ACTION} disabled={uploading} onClick={() => setPicking((n) => n + 1)}>
              <Images className="size-4 shrink-0" aria-hidden="true" />
              Your pieces
            </button>
            <button type="button" className={PHOTO_ACTION} disabled={uploading} onClick={() => inputRef.current?.click()}>
              <Upload className="size-4 shrink-0" aria-hidden="true" />
              Upload
            </button>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {stockPhoto && (
        <p className="border-b border-umber-50 bg-ivory-200 px-4 py-2.5 text-[12px] leading-relaxed text-espresso-soft">
          {shopShows ? "The shop shows one of your own pieces in place of this stock photo." : "The shop shows this stock photo until the tile's page has pieces."} Choose from your pieces to pick which.
        </p>
      )}

      {/* Tile Details */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Field label="Name" required>
          <input value={tile.name} maxLength={60} disabled={!editable} onChange={(e) => onChange({ name: e.target.value })} placeholder="e.g. Dresses" />
        </Field>
        <Field label="Tagline">
          <input value={tile.tagline ?? ""} maxLength={80} disabled={!editable} onChange={(e) => onChange({ tagline: e.target.value })} placeholder="e.g. Draped, tailored, made in Europe" />
        </Field>
        <Field
          label="Opens"
          required
          error={tile.url && !linked ? "That page is no longer in the mega menu, so the shop leaves this tile out. Choose another." : undefined}
        >
          <PickerField
            value={linked ? tile.url : ""}
            options={pageOptions}
            disabled={!editable}
            onChange={(url) => onChange({ url })}
            title={`Where ${label} opens`}
            placeholder="Choose a page"
            searchPlaceholder="Search the menu, e.g. dresses or wigs"
            emptyText="The mega menu has no pages yet. Add some under Mega Menu first."
          />
        </Field>
      </div>

      {/* Tile Order */}
      {editable && (
        <div className="flex items-center border-t border-umber-50 px-2 py-1">
          <button type="button" className={ICON_ACTION} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} earlier`} title="Move earlier">
            <ArrowUp className="size-4 sm:hidden" aria-hidden="true" />
            <ArrowLeft className="hidden size-4 sm:block" aria-hidden="true" />
          </button>
          <button type="button" className={ICON_ACTION} disabled={index === total - 1} onClick={() => onMove(1)} aria-label={`Move ${label} later`} title="Move later">
            <ArrowDown className="size-4 sm:hidden" aria-hidden="true" />
            <ArrowRight className="hidden size-4 sm:block" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ml-auto flex min-h-10 items-center gap-1.5 px-3 text-[12px] font-medium text-espresso-soft transition-colors hover:text-error disabled:pointer-events-none disabled:opacity-30"
            disabled={total === 1}
            onClick={onRemove}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            Remove
          </button>
        </div>
      )}

      {picking > 0 && (
        <HomeTilePhotoPicker
          key={picking}
          open
          tile={tile}
          target={page?.target}
          products={products}
          onClose={() => setPicking(0)}
          onChoose={(image) => {
            onChange({ image });
            setPicking(0);
            toast("Photo chosen. Save the tiles to show it in the shop.", "success");
          }}
        />
      )}
    </li>
  );
}
