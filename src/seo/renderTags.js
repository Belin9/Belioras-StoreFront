/* SEO: a page's tags as HTML text */
import { headTags } from "./seo.js";

/**
 * The marker pair around the SEO tags in every HTML file. The build fills it
 * per page (scripts/seo/vitePluginSeo.js); the product edge function
 * (netlify/edge-functions/product-preview.js) refills it per request.
 */
export const SEO_START = "<!--seo:start-->";
export const SEO_END = "<!--seo:end-->";
export const SEO_BLOCK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;

export const escapeHtml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Pure (no Node or browser APIs), so the build and the edge function share it.
 * Every tag carries data-seo so the app swaps them on route changes.
 */
export function renderTags(meta, site) {
  return headTags(meta, site)
    .map(({ tag, attrs, text }) => {
      const attributes = Object.entries(attrs)
        .map(([k, v]) => ` ${k}="${escapeHtml(v)}"`)
        .join("");
      if (tag === "meta" || tag === "link") return `<${tag}${attributes} data-seo>`;
      // JSON-LD is already safe (its "<" are escaped); a title is text.
      const body = tag === "script" ? text : escapeHtml(text);
      return `<${tag}${attributes} data-seo>${body}</${tag}>`;
    })
    .join("\n    ");
}

/** The tags wrapped in their markers, ready to replace SEO_BLOCK. */
export function seoBlock(meta, site) {
  return `${SEO_START}\n    ${renderTags(meta, site)}\n    ${SEO_END}`;
}
