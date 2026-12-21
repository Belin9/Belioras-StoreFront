/**
 * Sizes in the order a shopper expects: letter sizes smallest to largest,
 * then numbered sizes (EU shoes) and lengths in inches, each ascending, then
 * anything else in its current order, with One Size last.
 */
const LETTERS = ["XXXS", "XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "3XL", "4XL", "5XL"];

function rank(name = "") {
  const n = name.trim().toUpperCase();
  if (/^ONE\s*SIZE$/.test(n)) return [4, 0];
  const letter = LETTERS.indexOf(n);
  if (letter !== -1) return [0, letter];
  const inches = n.match(/^(\d+(?:\.\d+)?)\s*(?:"|″|IN(?:CH(?:ES)?)?)$/);
  if (inches) return [2, Number(inches[1])];
  const numbered = n.match(/^(?:EU\s*)?(\d+(?:\.\d+)?)/);
  if (numbered) return [1, Number(numbered[1])];
  return [3, 0];
}

export function naturalSizeOrder(sizes) {
  return sizes
    .map((size, index) => ({ size, index, key: rank(size.name) }))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.index - b.index)
    .map((entry) => entry.size);
}
