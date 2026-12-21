/** Pure helpers over the whole menu tree. */
import { matchesTarget, menuSlug } from "@/utils/menuTargets";

/** How many pieces a target shows, or null while products are loading. */
export function countFor(target, products) {
  if (!products || !target) return null;
  return products.filter((p) => matchesTarget(p, target)).length;
}

/** Links that currently lead to an empty page. */
export function emptyLinks(tree, products) {
  if (!products) return [];
  return tree.flatMap((root) =>
    (root.sections ?? []).flatMap((section) =>
      (section.items ?? [])
        .filter((item) => countFor(item.target, products) === 0)
        .map((item) => ({ ...item, rootLabel: root.label })),
    ),
  );
}

/** Every link across every item, for the summary line. */
export function totalLinks(tree) {
  return tree.reduce(
    (n, root) => n + (root.sections ?? []).reduce((m, s) => m + (s.items ?? []).length, 0),
    0,
  );
}

export function patchRootIn(tree, rootId, patch) {
  return tree.map((r) => (r.id === rootId ? { ...r, ...patch } : r));
}

export function removeRootIn(tree, rootId) {
  return tree.filter((r) => r.id !== rootId);
}

/** Swap an item with its neighbour, or return the tree unchanged at the ends. */
export function moveRootIn(tree, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= tree.length) return tree;

  const next = [...tree];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** A new top-level item. Its address comes from its name and never takes one the shop uses. */
export function addRootIn(tree, { label, target }) {
  const slug = menuSlug(label, new Set(tree.map((r) => r.slug)), { reserved: true });
  const root = {
    id: `menu-${slug}-${Date.now().toString(36)}`,
    label,
    slug,
    url: `/${slug}`,
    target,
    sections: [],
    tiles: [],
  };
  return [...tree, root];
}

/** A column's address segment: from its heading, and the same wherever it is read. */
export function sectionSlug(section) {
  return section?.slug ?? menuSlug(section?.title || "links");
}

/**
 * A new link, addressed /item/column/link-name — the same three layers the
 * menu shows (Dresses › Shop by Colour › White Dresses) — unique across the
 * menu. An existing link keeps its address when renamed or moved.
 */
export function newLeaf(tree, root, section, { label, target }) {
  const prefix = `${root.slug}/${sectionSlug(section)}/`;
  const taken = new Set(
    tree.flatMap((r) => (r.sections ?? []).flatMap((s) => s.items.map((i) => i.slug)))
      .filter((slug) => slug?.startsWith(prefix))
      .map((slug) => slug.slice(prefix.length)),
  );
  const segment = menuSlug(label, taken);
  return {
    id: `${root.id}-${segment}-${Date.now().toString(36)}`,
    label,
    slug: `${prefix}${segment}`,
    url: `/${prefix}${segment}`,
    target,
  };
}

/** Every page in the menu, for choosing where a feature tile links. */
export function menuPages(tree) {
  return tree.flatMap((root) => [
    { id: root.id, name: root.label, context: "Menu item", url: root.url, target: root.target },
    ...(root.sections ?? []).flatMap((section) =>
      section.items.map((item) => ({
        id: item.id,
        name: item.label,
        context: `${root.label} › ${section.title}`,
        url: item.url,
        target: item.target,
      })),
    ),
  ]);
}

/** "DRESSES" reads as "Dresses" in a list; labels already in mixed case are kept. */
export function readableLabel(label = "") {
  return label === label.toUpperCase() ? label.charAt(0) + label.slice(1).toLowerCase() : label;
}

/**
 * menuPages() as options for a PickerField: the top-level items first under
 * "Main menu", then each column's links under "Item › Column".
 */
export function menuPageOptions(pages) {
  return pages.map((p) => {
    const top = p.context === "Menu item";
    return {
      value: p.url,
      label: readableLabel(p.name),
      group: top ? "Main menu" : p.context.split(" › ").map(readableLabel).join(" › "),
      hint: p.url,
    };
  });
}
