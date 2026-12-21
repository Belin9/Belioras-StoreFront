/* Admin Dashboard: AmountInput */
import { forwardRef } from "react";

import { cn } from "@/utils/cn";

/**
 * A number field with its unit inside the box (€ by default). Works inside
 * <Field>: the id, styling and aria props Field hands down land on the input.
 */
const AmountInput = forwardRef(function AmountInput({ unit = "€", className, ...props }, ref) {
  return (
    <div className="relative w-full">
      <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-espresso-soft">
        {unit}
      </span>
      <input ref={ref} type="number" min="0" inputMode="decimal" {...props} className={cn(className, "pl-8 tabular-nums")} />
    </div>
  );
});

export default AmountInput;
