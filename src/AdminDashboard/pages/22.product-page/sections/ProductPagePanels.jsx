/* Admin Dashboard Page: Product page - ProductPagePanels */
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Bold, ChevronDown, Info, List, Plus, RotateCcw, Star, Trash2 } from "lucide-react";

import Panel from "@/AdminDashboard/components/Panel";
import Switch from "@/AdminDashboard/components/Switch";
import RichText from "@/components/shared/RichText";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { cn } from "@/utils/cn";
import { MAX_ROWS, STANDARD_ROWS, newRowId } from "@/utils/productPageRows";
import { ROW_ICONS, ROW_ICON_LABELS, TRUST_ICONS, TRUST_ICON_LABELS } from "@/utils/trustIcons";

export const MAX_TRUST = 4;

const KIND_NOTES = {
  shipping: "Also shows the live shipping rates and a link to the Shipping Policy page.",
  returns: "Also shows the piece's own returns line and a link to the Return & Refund Policy page.",
};

const ADD_BUTTON =
  "inline-flex min-h-10 items-center gap-2 border border-espresso px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-espresso hover:text-ivory-50 disabled:opacity-40";
const LABEL = "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-soft";

/**
 * The short lines under Add to bag: add, edit, reorder and delete up to four,
 * with a preview of how they read on the product page.
 */
export function TrustRowPanel({ register, watch, setValue, fields, append, remove, move }) {
  const lines = watch("productTrust") ?? [];
  const shown = lines.filter((l) => l?.text?.trim());
  const on = watch("productShow.trust") !== false;
  const full = fields.length >= MAX_TRUST;

  return (
    <Panel
      title="Trust lines"
      hint={`Up to ${MAX_TRUST} short lines under Add to bag on every product page, such as Free shipping within Germany.`}
      action={
        <div className="flex flex-wrap items-center gap-3">
          <Switch
            checked={on}
            onChange={(v) => setValue("productShow.trust", v, { shouldDirty: true })}
            label="Show the trust lines on product pages"
            text={on ? "Shown" : "Hidden"}
          />
          <button type="button" disabled={full} onClick={() => append({ icon: "star", text: "" })} className={ADD_BUTTON}>
            <Plus className="size-4" aria-hidden="true" />
            Add a line
          </button>
        </div>
      }
    >
      {!on && <p className="text-[12px] text-espresso-soft">Hidden on every product page. The lines are kept for when you turn them back on.</p>}
      <div className={cn("grid gap-5 transition-opacity xl:grid-cols-[minmax(0,1fr)_17rem]", !on && "opacity-50")}>
        {fields.length === 0 ? (
          <p className="text-[13px] text-espresso-soft">No lines. Use Add a line to create one.</p>
        ) : (
          <ul className="space-y-2">
            {fields.map((f, i) => {
              const current = lines[i]?.icon ?? "star";
              return (
                <li key={f.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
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
                        className={cn("flex size-10 items-center justify-center transition-colors", current === id ? "bg-espresso text-ivory-50" : "text-espresso-soft hover:text-espresso")}
                      >
                        <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <input
                    {...register(`productTrust.${i}.text`)}
                    aria-label={`Line ${i + 1}`}
                    maxLength={60}
                    placeholder="e.g. Free shipping within Germany"
                    className="input h-10 min-w-0 flex-1 basis-40"
                  />
                  <div className="flex gap-1">
                    <RowButton label="Move up" icon={ArrowUp} disabled={i === 0} onClick={() => move(i, i - 1)} />
                    <RowButton label="Move down" icon={ArrowDown} disabled={i === fields.length - 1} onClick={() => move(i, i + 1)} />
                    <RowButton label="Delete this line" icon={Trash2} danger onClick={() => remove(i)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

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
 * Every row under Add to bag, in order: Shipping, Pre-Order, Returns,
 * Responsible Production and any staff add. Each can be renamed, given an
 * icon, written, hidden, moved and deleted. `ready` is false until the
 * server stores the list: texts and on/off still save, the rest waits.
 */
export function RowsPanel({ register, watch, setValue, fields, append, remove, move, ready }) {
  const [open, setOpen] = useState(null);
  const [removing, setRemoving] = useState(null);
  const rows = watch("productRows") ?? [];
  const full = fields.length >= MAX_ROWS;
  // Shipping and Returns carry live extras, so they come back as themselves rather than as plain rows.
  const missing = STANDARD_ROWS.filter((s) => s.kind !== "text" && !rows.some((r) => r.id === s.id));

  const add = (row) => {
    append(row);
    setOpen(fields.length);
  };

  return (
    <Panel
      title="Rows under Add to bag"
      hint={`The rows on every product page, in this order. Add up to ${MAX_ROWS}, rename, reorder, hide or delete them. A row with no text is hidden.`}
      action={
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={full} onClick={() => add({ id: newRowId(), kind: "text", title: "", icon: "info", text: "", show: true })} className={ADD_BUTTON}>
            <Plus className="size-4" aria-hidden="true" />
            Add a row
          </button>
          {missing.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={full}
              onClick={() => add({ id: s.id, kind: s.kind, title: s.title, icon: s.icon, text: "", show: true })}
              className={ADD_BUTTON}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Restore {s.title}
            </button>
          ))}
        </div>
      }
    >
      {!ready && (
        <p className="border-l-2 border-gold-500 bg-gold-500/5 px-4 py-3 text-[13px] text-espresso">
          <strong className="font-semibold">Waiting on a server update.</strong> The texts and on/off switches of Shipping, Pre-Order,
          Return &amp; Refund and Responsible Production save now. New rows, new names, the order and deletions will save once the
          server is updated.
        </p>
      )}
      <p className="text-[12px] text-espresso-soft">
        Above these, each piece shows its own Description, Details, Size Guide and Care, written on the piece in Products.
      </p>

      {fields.length === 0 ? (
        <p className="text-[13px] text-espresso-soft">No rows: product pages show none. Use Add a row to create one.</p>
      ) : (
        <ul className="divide-y divide-umber-50 border border-umber-50 bg-white">
          {fields.map((f, i) => {
            const row = rows[i] ?? {};
            const Icon = ROW_ICONS[row.icon] ?? Info;
            const isOpen = open === i;
            const on = row.show !== false;
            const complete = row.title?.trim() && (row.text?.trim() || row.kind !== "text");
            const status = !on ? ["Off", "bg-umber-50 text-espresso-soft"] : complete ? ["Shown", "bg-success/10 text-success"] : ["Incomplete", "bg-gold-500/15 text-gold-800"];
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
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] text-espresso">{row.title?.trim() || "Untitled row"}</span>
                      {KIND_NOTES[row.kind] && <span className="block truncate text-[11px] text-espresso-soft">{row.kind === "shipping" ? "With the live shipping rates" : "With the piece's own returns line"}</span>}
                    </span>
                    <span className={cn("shrink-0 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] max-[400px]:hidden", status[1])}>{status[0]}</span>
                    <ChevronDown className={cn("size-4 shrink-0 text-espresso-soft transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                  </button>
                  <Switch
                    checked={on}
                    onChange={(v) => setValue(`productRows.${i}.show`, v, { shouldDirty: true })}
                    label={`Show ${row.title?.trim() || "this row"} on product pages`}
                  />
                </div>
                {isOpen && (
                  <div className="space-y-4 border-t border-umber-50 bg-ivory-50 px-4 py-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <label className="min-w-0 flex-1 basis-56">
                        <span className={LABEL}>Title</span>
                        <input {...register(`productRows.${i}.title`)} maxLength={40} placeholder="e.g. Payment" className="input h-10 w-full" />
                      </label>
                      <div className="flex gap-1">
                        <RowButton label="Move up" icon={ArrowUp} disabled={i === 0} onClick={() => { move(i, i - 1); setOpen(i - 1); }} />
                        <RowButton label="Move down" icon={ArrowDown} disabled={i === fields.length - 1} onClick={() => { move(i, i + 1); setOpen(i + 1); }} />
                        <RowButton label="Delete this row" icon={Trash2} danger onClick={() => setRemoving(i)} />
                      </div>
                    </div>
                    {KIND_NOTES[row.kind] && <p className="text-[12px] text-espresso-soft">{KIND_NOTES[row.kind]}</p>}
                    <div>
                      <span className={LABEL}>Icon</span>
                      <div role="radiogroup" aria-label="Icon" className="flex flex-wrap border border-umber-100 bg-white">
                        {Object.entries(ROW_ICONS).map(([id, RowIcon]) => (
                          <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={row.icon === id}
                            title={ROW_ICON_LABELS[id]}
                            aria-label={ROW_ICON_LABELS[id]}
                            onClick={() => setValue(`productRows.${i}.icon`, id, { shouldDirty: true })}
                            className={cn("flex size-10 items-center justify-center transition-colors", row.icon === id ? "bg-espresso text-ivory-50" : "text-espresso-soft hover:text-espresso")}
                          >
                            <RowIcon className="size-4" strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </div>
                    <PolicyEditor name={`productRows.${i}.text`} text={row.text ?? ""} register={register} setValue={setValue} flush />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          remove(removing);
          setRemoving(null);
          setOpen(null);
        }}
        title="Delete this row?"
        description={`“${rows[removing]?.title?.trim() || "Untitled row"}” will no longer show on product pages once you save. Switch it off instead to keep its text for later.`}
        confirmLabel="Delete row"
      />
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
