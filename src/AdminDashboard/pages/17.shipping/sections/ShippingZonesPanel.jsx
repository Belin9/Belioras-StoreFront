/* Admin Dashboard Page: Shipping - ShippingZonesPanel */
import Field from "@/components/ui/Field";
import AmountInput from "@/AdminDashboard/components/AmountInput";
import Panel, { PanelRows } from "@/AdminDashboard/components/Panel";

export default function ShippingZonesPanel({ zones, onChange }) {

  // Built against the already-resolved `zones` prop, not a functional state
  // updater: the parent's own state starts `null` until the first edit, and
  // a functional updater would receive that `null` rather than the seeded
  // default, breaking the very first change.
  const patch = (index, changes) =>
    onChange(zones.map((z, i) => (i === index ? { ...z, ...changes } : z)));

  return (
    <PanelRows>
      <Panel
        title="Shipping zones"
        hint="One flat rate per zone. Add an amount under Free above and orders over it ship free; leave it empty to always charge."
      >
        <ul className="-my-2 divide-y divide-umber-50">
          {zones.map((zone, i) => (
            <li key={zone.id} className="grid gap-4 py-5 first:pt-2 last:pb-2 sm:grid-cols-[minmax(0,1fr)_10rem_10rem] sm:items-end">
              <div className="min-w-0 sm:pb-2.5">
                <p className="font-display text-[17px] text-espresso">{zone.label}</p>
                <p className="mt-0.5 text-[12px] text-espresso-soft">
                  {zone.flat ? `€${Number(zone.flat).toFixed(2)} per order` : "Ships free"}
                  {zone.flat && zone.freeThreshold ? `, free over €${zone.freeThreshold}` : ""}
                </p>
              </div>
              <Field label="Flat rate">
                <AmountInput step="0.01" value={zone.flat ?? 0} onChange={(e) => patch(i, { flat: Number(e.target.value) })} />
              </Field>
              <Field label="Free above">
                <AmountInput
                  step="1"
                  placeholder="None"
                  value={zone.freeThreshold ?? ""}
                  onChange={(e) => patch(i, { freeThreshold: e.target.value ? Number(e.target.value) : undefined })}
                />
              </Field>
            </li>
          ))}
        </ul>
      </Panel>
    </PanelRows>
  );
}
