/* Admin Dashboard: IconChoice */
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import { cn } from "@/utils/cn";

/**
 * Picks one icon from a set: a single square button showing the current icon,
 * opening a small menu of the rest with their names. Takes one field's room
 * instead of a whole row of buttons. `icons` maps id to component, `labels`
 * id to name.
 */
export default function IconChoice({ value, icons, labels, onChange, label = "Icon", disabled = false }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const Current = icons[value] ?? Object.values(icons)[0];

  /* Close on a click elsewhere or Escape */
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !root.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${labels[value] ?? value}`}
        title={labels[value]}
        className="flex h-10 items-center gap-1.5 border border-umber-100 bg-white pl-3 pr-2.5 text-espresso transition-colors hover:border-espresso/50 disabled:opacity-50"
      >
        <Current className="size-4" strokeWidth={1.5} aria-hidden="true" />
        <ChevronDown className={cn("size-3.5 text-espresso-soft transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open && (
        <ul role="listbox" aria-label={label} className="absolute left-0 top-full z-20 mt-1 grid w-60 grid-cols-1 border border-umber-100 bg-white py-1 shadow-large">
          {Object.entries(icons).map(([id, Icon]) => (
            <li key={id} role="option" aria-selected={value === id}>
              <button
                type="button"
                onClick={() => {
                  onChange(id);
                  setOpen(false);
                }}
                className={cn("flex min-h-10 w-full items-center gap-3 px-3 text-left text-[13px] text-espresso transition-colors hover:bg-ivory-500", value === id && "font-medium")}
              >
                <Icon className="size-4 shrink-0 text-espresso-soft" strokeWidth={1.5} aria-hidden="true" />
                <span className="flex-1">{labels[id] ?? id}</span>
                {value === id && <Check className="size-4 text-gold-700" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
