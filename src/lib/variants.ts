import { z } from "zod";
import type { ProductVariant } from "./types";

export const productVariantsSchema = z.array(z.object({
  id: z.string().uuid("Identificador de variante inválido."),
  name: z.string().trim().min(1, "Escribe el nombre de la variante.").max(100, "Máximo 100 caracteres."),
  available: z.boolean(),
})).max(50, "Máximo 50 variantes por producto.").superRefine((variants, context) => {
  const ids = new Set<string>();
  const names = new Set<string>();
  variants.forEach((variant, index) => {
    const name = variant.name.toLocaleLowerCase("es");
    if (ids.has(variant.id.toLowerCase())) {
      context.addIssue({ code: "custom", path: [index, "name"], message: "Identificador repetido. Elimina esta variante y agrégala de nuevo." });
    }
    if (names.has(name)) {
      context.addIssue({ code: "custom", path: [index, "name"], message: "Ya existe una variante con ese nombre." });
    }
    ids.add(variant.id.toLowerCase());
    names.add(name);
  });
});

export type VariantSelection =
  | { ok: true; variant: ProductVariant | null }
  | { ok: false; error: string };

export function resolveOrderVariant(
  variants: ProductVariant[] | undefined,
  variantId?: string,
): VariantSelection {
  const options = variants ?? [];
  if (options.length === 0) {
    return variantId
      ? { ok: false, error: "Las opciones del producto cambiaron. Recarga la página antes de pedir." }
      : { ok: true, variant: null };
  }
  if (!options.some(option => option.available)) {
    return { ok: false, error: "Este producto no tiene variantes disponibles en este momento." };
  }
  if (!variantId) return { ok: false, error: "Selecciona una variante para tu pedido." };
  const variant = options.find(option => option.id.toLowerCase() === variantId.toLowerCase());
  if (!variant?.available) {
    return { ok: false, error: "La variante elegida ya no está disponible. Recarga la página y elige otra." };
  }
  return { ok: true, variant };
}
