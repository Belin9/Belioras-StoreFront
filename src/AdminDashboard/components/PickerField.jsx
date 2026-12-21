/* Admin Dashboard: PickerField */
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";

import Modal from "@/components/common/Modal";
import { cn } from "@/utils/cn";

/**
 * A choice from a long list, made in a dialog with a search box instead of a
 * native dropdown. Options are `{ value, label, group?, hint? }`; options that
 * share a group are listed under its heading, in the order given.
 *
 * Drop it inside <Field> where a <select> would go: Field's id, styling and
 * aria props land on the button that opens the dialog.
 */
export default function PickerField({
  value,
  options,
  onChange,
  title = "Choose",
  placeholder = "Choose…",
  searchPlaceholder = "Search",
  emptyText = "Nothing to choose from yet.",
  disabled = false,
  className,
  ...buttonProps
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <button
        type="button"
        {...buttonProps}
        disabled={disabled}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={cn("flex items-center gap-3 text-left disabled:cursor-default disabled:opacity-60", className, "pr-3.5")}
      >
        <span className="min-w-0 flex-1 truncate">
          {selected ? (
            <>
              {selected.label}
              {selected.group && <span className="ml-2 text-[12px] text-espresso-soft">{selected.group}</span>}
            </>
          ) : (
            <span className="text-espresso-soft">{placeholder}</span>
          )}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-espresso-soft" aria-hidden="true" />
      </button>

      {open && (
        <PickerDialog
          title={title}
          value={value}
          options={options}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          onClose={() => setOpen(false)}
          onPick={(v) => {
            onChange(v);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function PickerDialog({ title, value, options, searchPlaceholder, emptyText, onClose, onPick }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)));
  const listRef = useRef(null);
  const searchRef = useRef(null);

  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () => (q ? options.filter((o) => `${o.label} ${o.group ?? ""} ${o.hint ?? ""}`.toLowerCase().includes(q)) : options),
    [options, q],
  );

  // Group in the order options arrive, keeping each option's place in `matches`
  // so the keyboard can step through them in the order they are drawn.
  const groups = useMemo(() => {
    const out = [];
    matches.forEach((option, index) => {
      const name = option.group ?? "";
      let group = out.find((g) => g.name === name);
      if (!group) out.push((group = { name, items: [] }));
      group.items.push({ option, index });
    });
    return out;
  }, [matches]);

  const order = groups.flatMap((g) => g.items.map((i) => i.index));
  const position = Math.max(0, order.indexOf(active));

  /* Focus the search once the dialog has taken focus, and bring the current choice into view */
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      searchRef.current?.focus();
      listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(id);
  }, []);

  /* Keep the highlighted option visible while stepping with the keyboard */
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e) => {
    // Enter picks; it must never submit a form the picker sits inside.
    if (e.key === "Enter") e.preventDefault();
    if (!order.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive(order[(position + step + order.length) % order.length]);
    } else if (e.key === "Enter") {
      const option = matches[order[position]];
      if (option) onPick(option.value);
    }
  };

  return (
    <Modal open onClose={onClose} title={title} width="max-w-xl" bodyClassName="flex max-h-[calc(100dvh-9rem)] flex-col sm:max-h-[70vh]">
      <div className="border-b border-umber-50 px-6 py-4">
        <label className="relative block">
          <span className="sr-only">{searchPlaceholder}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-espresso-soft" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(-1);
            }}
            onKeyDown={onKeyDown}
            placeholder={searchPlaceholder}
            role="combobox"
            aria-expanded="true"
            aria-controls="picker-options"
            aria-activedescendant={order.length ? `picker-option-${order[position]}` : undefined}
            autoComplete="off"
            className="input h-11 w-full pl-9"
          />
        </label>
        <p className="mt-2 text-[12px] text-espresso-soft" aria-live="polite">
          {q ? `${matches.length} of ${options.length} shown` : `${options.length} to choose from`}
        </p>
      </div>

      <div ref={listRef} id="picker-options" role="listbox" aria-label={title} className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {!options.length ? (
          <p className="px-3 py-6 text-[13px] text-espresso-soft">{emptyText}</p>
        ) : !matches.length ? (
          <p className="px-3 py-6 text-[13px] text-espresso-soft">Nothing matches “{query.trim()}”. Try a shorter word.</p>
        ) : (
          groups.map((group) => (
            <div key={group.name || "none"} role="group" aria-label={group.name || undefined} className="mb-2 last:mb-0">
              {group.name && (
                <p className="sticky top-0 z-[1] bg-ivory-50 px-3 pb-1.5 pt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-700">
                  {group.name}
                </p>
              )}
              <ul>
                {group.items.map(({ option, index }) => {
                  const isSelected = option.value === value;
                  const isActive = index === order[position];
                  return (
                    <li
                      key={`${option.value}-${index}`}
                      id={`picker-option-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={isSelected}
                      onMouseMove={() => index !== active && setActive(index)}
                      onClick={() => onPick(option.value)}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-[14px] text-espresso transition-colors",
                        isActive && "bg-ivory-500",
                        isSelected && "font-medium",
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{option.label}</span>
                        {option.hint && <span className="block truncate text-[12px] text-espresso-soft">{option.hint}</span>}
                      </span>
                      {isSelected && <Check className="size-4 shrink-0 text-gold-700" aria-hidden="true" />}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
}
