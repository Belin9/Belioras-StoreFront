/* Mega Menu Picker Options */
import { LABELS, matchesTarget } from "@/utils/menuTargets";

const SUBCAT_PREFIX = "subcat:";

/** A top-level item shows something broad; a link can show anything but a single
    product. A category's own types (Hair › Signature Braids…) are chosen inside
    "Category", once that category is picked — see subcategoriesOf/typesFor. */
export function kindsFor(mode) {
  if (mode === "item") {
    return [
      { id: "all", label: "Everything" },
      { id: "category", label: "A category" },
      { id: "label", label: "A label" },
    ];
  }
  return [
    { id: "category", label: "Category" },
    { id: "color", label: "Colour" },
    { id: "label", label: "Label" },
  ];
}

/** The Subcategories of a category that have types to pick (Hair, Latest Arrivals…). */
export function subcategoriesOf(categories = [], categoryId = "") {
  const category = categories.find((c) => c.id === categoryId);
  return (category?.subcategories ?? []).filter((s) => (s.types ?? []).length);
}

/** One Subcategory's types, as options. */
export function typesFor(categories = [], categoryId = "", subId = "") {
  const sub = categories.find((c) => c.id === categoryId)?.subcategories?.find((s) => s.id === subId);
  return (sub?.types ?? []).map((t) => ({ value: t.id, name: t.name }));
}

/** Colour filters can combine several values, such as two colours. */
export function isMulti(kind) {
  return kind === "color";
}

/** Kinds that can be narrowed to one category. */
export function isScoped(kind) {
  return kind === "color" || kind === "label";
}

export function optionsFor(kind, { categories = [], taxonomy = {} }) {
  if (kind === "category") return categories.map((c) => ({ value: c.id, name: c.name }));
  if (kind === "label") return Object.entries(LABELS).map(([value, name]) => ({ value, name }));
  return (taxonomy[kind]?.values ?? []).map((v) => ({ value: v.id, name: v.name ?? v.id, hex: v.hex }));
}

/** The picker's state -> a target, or null while nothing is chosen. */
export function targetFrom({ kind, values = [], category, sub = "", types = [], newOnly }) {
  if (kind === "all") return { kind: "all" };
  // A category narrowed to some of its types is stored as that Subcategory's
  // filter, scoped to the category — the same shape the storefront reads.
  if (kind === "category" && values[0] && sub && types.length) {
    return { kind: "filter", dimension: `subcat:${sub}`, values: [...types], category: values[0], ...(newOnly ? { newOnly: true } : {}) };
  }
  if (!values.length) return null;

  const onlyNew = newOnly ? { newOnly: true } : {};
  const scope = { ...(category ? { category } : {}), ...onlyNew };

  if (kind === "category") return { kind, id: values[0], ...onlyNew };
  if (kind === "label") return { kind, id: values[0], ...scope };
  return { kind: "filter", dimension: kind, values, ...scope };
}

/** A stored target -> the picker's state, so editing opens on what is there. */
export function stateFrom(target, defaultCategory = "") {
  if (!target) return { kind: null, values: [], category: defaultCategory, sub: "", types: [], newOnly: false };

  const base = { category: target.category ?? "", sub: "", types: [], newOnly: Boolean(target.newOnly) };
  switch (target.kind) {
    case "all":
      return { ...base, kind: "all", values: ["all"] };
    case "category":
      return { ...base, category: "", kind: "category", values: [target.id] };
    case "label":
      return { ...base, kind: "label", values: [target.id] };
    case "filter":
      if (String(target.dimension).startsWith(SUBCAT_PREFIX)) {
        // Opens on Category › its Subcategory › the chosen types.
        return {
          ...base,
          kind: "category",
          values: target.category ? [target.category] : [],
          category: "",
          sub: target.dimension.slice(SUBCAT_PREFIX.length),
          types: [...(target.values ?? [])],
        };
      }
      return { ...base, kind: target.dimension, values: [...(target.values ?? [])] };
    default:
      return { ...base, kind: null, values: [] };
  }
}

export function countFor(target, products = []) {
  return target ? products.filter((p) => matchesTarget(p, target)).length : 0;
}

export function piecesText(count) {
  if (count === null || count === undefined) return "";
  return count === 0 ? "No pieces yet" : `${count} ${count === 1 ? "piece" : "pieces"}`;
}
