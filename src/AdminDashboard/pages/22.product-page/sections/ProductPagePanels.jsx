/* Admin Dashboard Page: Product page - ProductPagePanels */
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Bold, ChevronDown, Clock, Info, Leaf, List, Plus, RotateCcw, Star, Trash2, Truck } from "lucide-react";

import Panel from "@/AdminDashboard/components/Panel";
import Switch from "@/AdminDashboard/components/Switch";
import RichText from "@/components/shared/RichText";
import { cn } from "@/utils/cn";
import { ROW_ICONS, ROW_ICON_LABELS, TRUST_ICONS, TRUST_ICON_LABELS } from "@/utils/trustIcons";

const POLICIES = [
  { name: "productShipping", show: "shipping", label: "Shipping Policy", icon: Truck, where: "Every product, under the live shipping rates" },
  { name: "productPreOrder", show: "preOrder", label: "Pre-Order Policy", icon: Clock, where: "Every product" },
  { name: "productReturns", show: "returns", label: "Return & Refund Policy", icon: RotateCcw, where: "Every product, under the piece's own returns line" },
  { name: "productResponsible", show: "responsible", label: "Responsible Production", icon: Leaf, where: "Every product" },
];

/**
 * The short lines under Add to bag: a preview of how they look on the
 * product page, then one compact row per line (pick an icon, type the text).
 */
export function TrustRowPanel({ register, watch, setValue }) {
  const lines = watch("productTrust") ?? [];
  const shown = lines.filter((l) => l?.text?.trim());
  const on = watch("productShow.trust") !== false;

  return (
    <Panel
      title="Trust row"
      hint="Up to four short lines under Add to bag on every product page. Leave a line empty to hide just that line."
      action={
        <Switch
          checked={on}
          onChange={(v) => setValue("productShow.trust", v, { shouldDirty: true })}
          label="Show the trust row on product pages"
          text={on ? "Shown" : "Hidden"}
        />
      }
    >
      {!on && <p className="text-[12px] text-espresso-soft">Hidden on every product page. The lines are kept for when you turn it back on.</p>}
      <div className={cn("grid gap-5 transition-opacity xl:grid-cols-[minmax(0,1fr)_17rem]", !on && "opacity-50")}>
        <ul className="space-y-2">
          {[0, 1, 2, 3].map((i) => {
            const current = lines[i]?.icon ?? "star";
            return (
              <li key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <div role="radiogroup" aria-label={`Icon for line ${i + 1}`} className="flex shrink-0 border border-umber-100 bg-white">
                  {Object.entries(TRUST_ICONS).map(([id, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={current === id}
                      title={TRUST_ICON_LABELS[id]}
                      aria-label={TRUST_ICON_LABELS[id]}
                      onClick={() => setValue(`productTrust.${i}.icon`, id, { shouldDirty: true })}
                      className={cn(
                        "flex size-10 items-center justify-center transition-colors",
                        current === id ? "bg-espresso text-ivory-50" : "text-espresso-soft hover:text-espresso",
                      )}
                    >
                      <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <input
                  {...register(`productTrust.${i}.text`)}
                  aria-label={`Line ${i + 1}`}
                  maxLength={60}
                  placeholder={`Line ${i + 1}, e.g. Free shipping within Germany`}
                  className="input h-10 min-w-0 flex-1"
                />
              </li>
            );
          })}
        </ul>

        {/* How it reads under Add to bag. */}
        <div className="self-start border border-umber-50 bg-ivory-50 px-4 py-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-espresso-soft">Preview</p>
          {shown.length ? (
            <ul className="space-y-2">
              {shown.map((l, i) => {
                const Icon = TRUST_ICONS[l.icon] ?? Star;
                return (
                  <li key={i} className="flex items-center gap-2.5 text-[13px] text-espresso-soft">
                    <Icon className="size-4 shrink-0 text-espresso-soft" strokeWidth={1.5} aria-hidden="true" />
                    {l.text}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[12px] text-espresso-soft">No lines: the product page shows none.</p>
          )}
        </div>
      </div>
    </Panel>
  );
}

/**
 * The policy rows in the product page's accordion, laid out like it: each
 * opens to its text, with Write and Preview, and Bold and Bullet buttons so
 * nobody has to remember the formatting.
 */
/** The most rows staff can add of their own. */
export const MAX_EXTRA_ROWS = 6;

/**
 * Rows staff add themselves (Payment, Delivery & duties, Gift wrapping…),
 * shown on every product page after the standard rows, in this order.
 * `ready` is false until the server stores them: the editor still works, and
 * says the rows will save once the server is updated.
 */
export function ExtraRowsPanel({ register, watch, setValue, fields, append, remove, move, ready }) {
  const [open, setOpen] = useState(null);
  const full = fields.length >= MAX_EXTRA_ROWS;

  return (
    <Panel
      title="Your own rows"
      hint={`Add up to ${MAX_EXTRA_ROWS} rows of your own, such as Payment or Delivery & duties. They show on every product page, after the rows above, in this order.`}
      action={
        <button
          type="button"
          disabled={full}
          onClick={() => {
            append({ title: "", icon: "info", text: "", show: true });
            setOpen(fields.length);
          }}
          className="inline-flex min-h-10 items-center gap-2 border border-espresso px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-espresso hover:text-ivory-50 disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add a row
        </button>
      }
    >
      {!ready && (
        <p className="border-l-2 border-gold-500 bg-gold-500/5 px-4 py-3 text-[13px] text-espresso">
          <strong className="font-semibold">Waiting on a server update.</strong> You can write your rows here, but they can&rsquo;t be
          saved until the server stores them. Everything else on this page saves as normal.
        </p>
      )}
      {fields.length === 0 ? (
        <p className="text-[13px] text-espresso-soft">No rows of your own yet. Use Add a row to create one.</p>
      ) : (
        <ul className="divide-y divide-umber-50 border border-umber-50 bg-white">
          {fields.map((f, i) => {
            const row = watch(`productExtra.${i}`) ?? {};
            const Icon = ROW_ICONS[row.icon] ?? Info;
            const isOpen = open === i;
            const on = row.show !== false;
            const ready = row.title?.trim() && row.text?.trim();
            const status = !on ? ["Off", "bg-umber-50 text-espresso-soft"] : ready ? ["Shown", "bg-success/10 text-success"] : ["Incomplete", "bg-gold-500/15 text-gold-800"];
            return (
              <li key={f.id}>
                <div className="flex items-center gap-1 pr-2 transition-colors hover:bg-brown-50/40 sm:gap-2 sm:pr-3">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className={cn("flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 text-left", !on && "opacity-55")}
                  >
                    <Icon className="size-[18px] shrink-0 text-espresso-soft" strokeWidth={1.4} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[14px] text-espresso">{row.title?.trim() || "Untitled row"}</span>
                    <span className={cn("shrink-0 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] max-[400px]:hidden", status[1])}>{status[0]}</span>
                    <ChevronDown className={cn("size-4 shrink-0 text-espresso-soft transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                  </button>
                  <Switch
                    checked={on}
                    onChange={(v) => setValue(`productExtra.${i}.show`, v, { shouldDirty: true })}
                    label={`Show ${row.title?.trim() || "this row"} on product pages`}
                  />
                </div>
                {isOpen && (
                  <div className="space-y-4 border-t border-umber-50 bg-ivory-50 px-4 py-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="min-w-0 flex-1 basis-56">
                        <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft">Title</span>
                        <input {...register(`productExtra.${i}.title`)} maxLength={40} placeholder="e.g. Payment" className="input h-10 w-full" />
                      </label>
                      <div className="flex gap-1">
                        <RowButton label="Move up" disabled={i === 0} onClick={() => { move(i, i - 1); setOpen(i - 1); }} icon={ArrowUp} />
                        <RowButton label="Move down" disabled={i === fields.length - 1} onClick={() => { move(i, i + 1); setOpen(i + 1); }} icon={ArrowDown} />
                        <RowButton label="Delete this row" onClick={() => { remove(i); setOpen(null); }} icon={Trash2} danger />
                      </div>
                    </div>
                    <div>
                      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft">Icon</span>
                      <div role="radiogroup" aria-label="Icon" className="flex flex-wrap border border-umber-100 bg-white">
                        {Object.entries(ROW_ICONS).map(([id, RowIcon]) => (
                          <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={row.icon === id}
                            title={ROW_ICON_LABELS[id]}
                            aria-label={ROW_ICON_LABELS[id]}
                            onClick={() => setValue(`productExtra.${i}.icon`, id, { shouldDirty: true })}
                            className={cn("flex size-10 items-center justify-center transition-colors", row.icon === id ? "bg-espresso text-ivory-50" : "text-espresso-soft hover:text-espresso")}
                          >
                            <RowIcon className="size-4" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                    <PolicyEditor name={`productExtra.${i}.text`} text={row.text ?? ""} register={register} setValue={setValue} flush />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function RowButton({ label, icon: Icon, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-10 items-center justify-center border border-umber-100 bg-white text-espresso-soft transition-colors disabled:opacity-30",
        danger ? "hover:border-error hover:text-error" : "hover:text-espresso",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

export function PolicyRowsPanel({ register, watch, setValue }) {
  const [open, setOpen] = useState(null);

  return (
    <Panel title="Policy rows" hint="The standard rows under Add to bag, on every product page, in this order. Switch a row off to hide it and keep its text; an empty text also hides it.">
      <ul className="divide-y divide-umber-50 border border-umber-50 bg-white">
        {POLICIES.map((p) => {
          const text = watch(p.name) ?? "";
          const isOpen = open === p.name;
          const on = watch(`productShow.${p.show}`) !== false;
          const status = !on ? ["Off", "bg-umber-50 text-espresso-soft"] : text.trim() ? ["Shown", "bg-success/10 text-success"] : ["Empty", "bg-gold-500/15 text-gold-800"];
          return (
            <li key={p.name}>
              <div className="flex items-center gap-3 pr-4 transition-colors hover:bg-brown-50/40">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : p.name)}
                className={cn("flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 text-left", !on && "opacity-55")}
              >
                <p.icon className="size-[18px] shrink-0 text-espresso-soft" strokeWidth={1.4} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] text-espresso">{p.label}</span>
                  <span className="block truncate text-[11px] text-espresso-soft">{p.where}</span>
                </span>
                <span className={cn("shrink-0 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] max-[400px]:hidden", status[1])}>{status[0]}</span>
                <ChevronDown className={cn("size-4 shrink-0 text-espresso-soft transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
              </button>
              <Switch
                checked={on}
                onChange={(v) => setValue(`productShow.${p.show}`, v, { shouldDirty: true })}
                label={`Show ${p.label} on product pages`}
              />
              </div>
              {isOpen && <PolicyEditor name={p.name} text={text} register={register} setValue={setValue} />}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function PolicyEditor({ name, text, register, setValue, flush = false }) {
  const [mode, setMode] = useState("write");
  const area = useRef(null);
  const { ref, ...field } = register(name);

  // Wraps the selection in **…**, or starts the selected lines with "- ".
  const apply = (kind) => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    let next;
    let caret;
    if (kind === "bold") {
      const picked = value.slice(a, b) || "bold text";
      next = `${value.slice(0, a)}**${picked}**${value.slice(b)}`;
      caret = a + picked.length + 4;
    } else {
      const start = value.lastIndexOf("\n", a - 1) + 1;
      const block = value.slice(start, b).split("\n").map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n");
      next = `${value.slice(0, start)}${block}${value.slice(b)}`;
      caret = start + block.length;
    }
    setValue(name, next, { shouldDirty: true });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  const TAB = "px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors";

  return (
    <div className={flush ? "" : "border-t border-umber-50 bg-ivory-50 px-4 py-4"}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Editor" className="flex border border-umber-100 bg-white">
          {["write", "preview"].map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn(TAB, mode === m ? "bg-espresso text-ivory-50" : "text-espresso-soft hover:text-espresso")}>
              {m === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
        {mode === "write" && (
          <div className="flex gap-1">
            <button type="button" onClick={() => apply("bold")} title="Bold" aria-label="Bold" className="flex size-8 items-center justify-center border border-umber-100 bg-white text-espresso-soft hover:text-espresso">
              <Bold className="size-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => apply("bullet")} title="Bullet points" aria-label="Bullet points" className="flex size-8 items-center justify-center border border-umber-100 bg-white text-espresso-soft hover:text-espresso">
              <List className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {mode === "write" ? (
        <>
          <textarea
            {...field}
            ref={(el) => {
              ref(el);
              area.current = el;
            }}
            rows={10}
            className="input h-auto min-h-52 w-full resize-y py-3 leading-relaxed"
          />
          <p className="mt-1.5 text-[11px] text-espresso-soft">A blank line starts a new paragraph. Leave the text empty to hide this row.</p>
        </>
      ) : (
        <div className="min-h-52 border border-umber-50 bg-white px-4 py-3 text-sm text-espresso-soft">
          {text.trim() ? <RichText text={text} /> : <p>Empty: this row is hidden on the product page.</p>}
        </div>
      )}
    </div>
  );
}
