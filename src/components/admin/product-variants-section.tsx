"use client";

import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/ui/field-error";
import type { ProductInput } from "@/lib/schemas";

export function ProductVariantsSection({ form }: { form: UseFormReturn<ProductInput> }) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "variants",
    // Keep the persisted variant UUID separate from React Hook Form's row key.
    keyName: "fieldKey",
  });
  const errors = form.formState.errors.variants;

  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">Variantes (opcional)</h3>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
            Agrega colores, tallas o combinaciones como Negro / M y Negro / L.
            Cada fila será una opción que el cliente podrá elegir. Todas usan el precio del producto.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={fields.length >= 50}
          onClick={() => append({ id: crypto.randomUUID(), name: "", available: true })}>
          <Plus className="size-4" /> Agregar variante
        </Button>
      </div>
      {fields.length === 0 ? (
        <p className="mt-4 rounded-xl bg-paper-2 p-4 text-sm text-muted">
          Sin variantes. El cliente podrá pedir directamente sin elegir una opción.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {fields.map((field, index) => (
            <div key={field.fieldKey} className="rounded-xl border border-ink/10 p-3">
              <input type="hidden" {...form.register(`variants.${index}.id`)} />
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <Label htmlFor={`variant-${field.fieldKey}`}>Nombre de la variante</Label>
                  <Input id={`variant-${field.fieldKey}`} placeholder="Ej. Azul, Talla M o Negro / M" maxLength={100}
                    aria-invalid={Boolean(errors?.[index]?.name)} {...form.register(`variants.${index}.name`)} />
                </div>
                <Button type="button" variant="ghost" size="icon-sm" className="mb-1 text-danger"
                  aria-label={`Eliminar variante ${index + 1}`} onClick={() => remove(index)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <FieldError message={errors?.[index]?.name?.message ?? errors?.[index]?.id?.message} />
              <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-black" {...form.register(`variants.${index}.available`)} />
                Disponible para pedidos
              </label>
            </div>
          ))}
          <p className="text-sm text-muted">Desmarca una variante para mostrarla como agotada. Si todas están agotadas, se bloquearán los pedidos. Eliminar todas las filas vuelve a dejar el producto sin variantes.</p>
        </div>
      )}
      <FieldError message={errors?.root?.message ?? errors?.message} />
    </section>
  );
}
