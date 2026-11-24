/* Netlify Edge Function: product link previews */
import { productSeo, titleCase } from "../../src/seo/seo.js";
import { SEO_BLOCK, seoBlock } from "../../src/seo/renderTags.js";

/**
 * WhatsApp, iMessage, Facebook and X read a shared link's <meta> tags and
 * never run JavaScript. The build writes tags only for the seed catalogue, so
 * a piece added in the admin would preview as the home page.
 *
 * For every /product/<slug> request this fetches the piece from the live API
 * (through the site's own /api proxy) and swaps the page's SEO block for its
 * name, description, price and lead photo. If anything goes wrong (unknown
 * slug, slow or failing API, unexpected page) the page is served untouched,
 * so the shop never breaks because of a preview.
 */

const TIMEOUT_MS = 2500;

export default async function productPreview(request, context) {
  const url = new URL(request.url);
  const slug = decodeURIComponent(url.pathname.replace(/^\/product\//, "").replace(/\/+$/, ""));
  if (!slug || slug.includes("/")) return;

  const [page, product] = await Promise.all([context.next(), loadProduct(url.origin, slug)]);
  if (!product || !(page.headers.get("content-type") ?? "").includes("text/html")) return page;

  const html = await page.text();
  if (!SEO_BLOCK.test(html)) return new Response(html, page);

  const site = (globalThis.Netlify?.env.get("SITE_URL") || url.origin).replace(/\/+$/, "");
  const colorways = product.colorways ?? [];
  const meta = productSeo(site, product, {
    // The lead colour's photos first: they are what the shop shows first.
    images: [...colorways.flatMap((w) => w.images ?? []), ...(product.images ?? [])],
    available: Number(product.stock) || 0,
    category: product.collectionId ? { label: titleCase(product.collectionId), url: `/${product.collectionId}` } : null,
    rating: product.rating ?? 0,
    reviewCount: product.reviewCount ?? 0,
  });

  const headers = new Headers(page.headers);
  headers.delete("content-length");
  headers.delete("etag");
  headers.set("cache-control", "public, max-age=0, must-revalidate");
  // A price or photo change reaches previews within five minutes.
  headers.set("netlify-cdn-cache-control", "public, s-maxage=300, stale-while-revalidate=86400");
  return new Response(html.replace(SEO_BLOCK, () => seoBlock(meta, site)), { status: page.status, headers });
}

/** The live piece, or null when it is missing, hidden or slow. */
async function loadProduct(origin, slug) {
  try {
    const res = await fetch(`${origin}/api/v1/storefront/products/${encodeURIComponent(slug)}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const body = await res.json();
    const product = body?.data ?? body;
    return product?.slug && product.status !== "draft" && product.status !== "archived" ? product : null;
  } catch {
    return null;
  }
}

export const config = {
  path: "/product/*",
  // Never let a preview problem take the page down.
  onError: "bypass",
};
