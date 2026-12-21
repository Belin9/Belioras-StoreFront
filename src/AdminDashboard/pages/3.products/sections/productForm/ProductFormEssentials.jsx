/* Admin Dashboard Page: Products - ProductFormEssentials */
import Field from "@/components/ui/Field";
import FormSection from "./ProductFormSection";

export default function ProductFormEssentials({ register, errors }) {
  return (
    <FormSection title="Basics">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_15rem]">
        <Field label="Name" required error={errors.name?.message}>
          <input {...register("name", { required: "Give the piece a name." })} placeholder="Aurora Satin Midi Dress" />
        </Field>
        <Field label="SKU" helper="Optional. Your own reference.">
          <input {...register("sku")} placeholder="e.g. BEL-P1" />
        </Field>
      </div>
      <Field label="Description" helper="The story of the piece, shown under Description on the product page.">
        <textarea {...register("description")} rows={6} className="h-auto min-h-36 resize-y leading-relaxed" />
      </Field>
    </FormSection>
  );
}
