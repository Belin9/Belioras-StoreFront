/* Home Tile Photos */
import { matchesTarget } from "./menuTargets";

/** Every photo of a piece, lead colour first, without repeats. */
export function photosOf(product) {
  const all = [...(product?.colorways ?? []).flatMap((w) => w.images ?? []), ...(product?.images ?? [])];
  return [...new Set(all.filter((src) => typeof src === "string" && src))];
}

/**
 * Where the shop keeps its own photos: the host and account of its product
 * photos, e.g. `https://ik.imagekit.io/<account>`. Read from the pieces
 * themselves, so a change of image account needs no code change.
 */
function shopPhotoHome(products) {
  for (const product of products) {
    for (const src of photosOf(product)) {
      try {
        const url = new URL(src);
        const account = url.pathname.split("/").filter(Boolean)[0];
        return account ? `${url.origin}/${account}/` : `${url.origin}/`;
      } catch {
        // not an absolute URL; try the next photo
      }
    }
  }
  return null;
}

/**
 * Whether a tile's photo is the shop's own: one of its pieces' photos, or one
 * uploaded to the same image account. Stock and demo photos (Unsplash, an old
 * test account) are not. Unknown (no pieces to compare with) counts as own.
 */
export function isShopPhoto(image, products = []) {
  if (!image) return false;
  const home = shopPhotoHome(products);
  if (!home) return true;
  return image.startsWith(home) || products.some((p) => photosOf(p).includes(image));
}

/** "Dresses" → "dress", "Gowns" → "gown": the word a piece of that kind is named with. */
function singular(name) {
  const word = String(name ?? "").trim().toLowerCase().split(/\s+/).at(-1) ?? "";
  if (word.endsWith("sses")) return word.slice(0, -2);
  return word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
}

/**
 * The lead photo for the page a tile opens: a piece named for the tile first
 * (a dress for "Dresses", not the coat that happens to come first on that
 * page), otherwise the first piece there with photos.
 */
export function leadPhotoFor(target, products = [], tileName = "") {
  if (!target) return null;
  const onPage = products.filter((p) => photosOf(p).length && matchesTarget(p, target));
  const word = singular(tileName);
  const named = word ? onPage.find((p) => new RegExp(`\\b${word}`, "i").test(p.name ?? "")) : null;
  const lead = named ?? onPage[0];
  return lead ? photosOf(lead)[0] : null;
}

/**
 * The photo a tile shows in the shop: its own when it is the shop's, otherwise
 * a photo of the shop's own pieces from the page it opens, so the home page
 * never shows demo pictures. Left as it is when that page has no pieces yet.
 */
export function tilePhoto(tile, target, products = []) {
  if (isShopPhoto(tile.image, products)) return tile.image;
  return leadPhotoFor(target, products, tile.name) ?? tile.image ?? null;
}
