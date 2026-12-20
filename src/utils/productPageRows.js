/**
 * The rows under Add to bag on every product page, as one ordered list that
 * staff add to, rename, reorder and delete in Dashboard › Product page.
 *
 * Stored as `settings.productPage.rows`. Until the server stores that list,
 * the four standard rows are built from the older fields (`shipping`,
 * `preOrder`, `returns`, `responsible`, `show`), and saving writes them back
 * there, so the texts keep saving either way. The dashboard and the product
 * page both read through `rowsFrom`, so they always agree.
 *
 * kind: "shipping" also shows the live shipping rates and the policy link,
 * "returns" the piece's own returns line and the policy link, "text" its text.
 */

export const MAX_ROWS = 10;

export const STANDARD_ROWS = [
  { id: "shipping", kind: "shipping", title: "Shipping Policy", icon: "truck", legacy: "shipping", show: "shipping" },
  { id: "preOrder", kind: "text", title: "Pre-Order Policy", icon: "clock", legacy: "preOrder", show: "preOrder" },
  { id: "returns", kind: "returns", title: "Return & Refund Policy", icon: "return", legacy: "returns", show: "returns" },
  { id: "responsible", kind: "text", title: "Responsible Production", icon: "leaf", legacy: "responsible", show: "responsible" },
];

const KINDS = ["shipping", "returns", "text"];

/** Does the stored product page carry the ordered list yet? */
export const hasRows = (page) => Array.isArray(page?.rows);

function clean(row, i) {
  return {
    id: String(row?.id || `row-${i}`),
    kind: KINDS.includes(row?.kind) ? row.kind : "text",
    title: String(row?.title ?? ""),
    icon: String(row?.icon || "info"),
    text: String(row?.text ?? ""),
    show: row?.show !== false,
  };
}

/** The rows in display order, from the list when stored, else from the older fields. */
export function rowsFrom(page) {
  if (hasRows(page)) return page.rows.slice(0, MAX_ROWS).map(clean);
  return STANDARD_ROWS.map((s) => ({
    id: s.id,
    kind: s.kind,
    title: s.title,
    icon: s.icon,
    text: String(page?.[s.legacy] ?? ""),
    show: page?.show?.[s.show] !== false,
  }));
}

/**
 * The older fields, from the list: each standard row's text and visibility.
 * A standard row that was deleted saves as hidden, keeping its stored text
 * (`stored`, the product page as last saved), so nothing written is lost.
 */
export function legacyFrom(rows, stored = {}) {
  const out = { show: {} };
  for (const s of STANDARD_ROWS) {
    const row = rows.find((r) => r.id === s.id);
    out[s.legacy] = row ? row.text.trim() : String(stored?.[s.legacy] ?? "");
    out.show[s.show] = row ? row.show !== false : false;
  }
  return out;
}

/** A shopper sees a row when it is switched on and has a title and something to show. */
export function visibleRows(page) {
  return rowsFrom(page).filter((r) => r.show && r.title.trim() && (r.text.trim() || r.kind !== "text"));
}

export const newRowId = () => `row-${Math.random().toString(36).slice(2, 10)}`;
