/* Layout Component: BagSync */
import { useEffect, useRef } from "react";

import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { getProducts } from "../../services/catalog/productsApi";

/**
 * Once per visit, checks the saved bag against the live catalogue, so a
 * shopper never sees yesterday's price and then a different total at
 * checkout (the server prices the order). Tells them in one toast what moved.
 */
export default function BagSync() {
  const { items, syncWith } = useCart();
  const { toast } = useToast();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || !items.length) return;
    done.current = true;
    getProducts()
      .then((products) => {
        const { repriced, reduced, removed } = syncWith(products);
        if (removed.length) {
          toast(`${list(removed)} ${removed.length === 1 ? "is" : "are"} no longer available and left your bag.`, "info");
        } else if (repriced.length || reduced.length) {
          toast("Your bag was updated to today's prices and stock.", "info");
        }
      })
      .catch(() => {});
    // Once, with the bag as it was saved.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  return null;
}

function list(names) {
  return names.length <= 2 ? names.join(" and ") : `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}
