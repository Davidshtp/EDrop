# Contrato de landing · EDrop

Landing = una página estática por producto, servida en `/<slug>/`. Los datos viven en Supabase; el código solo los consume.

## Archivos
```
src/app/(public)/<slug>/page.tsx     // "use client" (carga datos en vivo)
src/app/(public)/<slug>/layout.tsx   // servidor, metadata opcional
```

- `<slug>` debe coincidir con `landings.slug` en la base de datos.
- `page.tsx` es cliente porque usa `getLandingBySlug` desde el navegador.
- `metadata` solo se exporta desde `layout.tsx` (Next.js lo rechaza en cliente).
- El diseño es libre: no hay plantilla ni `config.ts`.

## Datos de entrada
El panel copia un JSON de handoff (`src/lib/product-json.ts`):

```json
{
  "schemaVersion": "1.0",
  "product": {
    "id": "uuid",
    "name": "Nombre del producto",
    "slug": "mi-producto",
    "description": "…",
    "priceCop": 89900,
    "compareAtPriceCop": 129900,
    "images": [{ "url": "https://…", "alt": "…" }],
    "videos": [{ "url": "https://…", "alt": "…" }]
  },
  "landing": { "slug": "mi-producto", "published": false, "route": "/mi-producto/" },
  "orderFields": ["firstName", "lastName", "phone", "city", "department", "address", "complement"],
  "contract": "docs/LANDING_SPEC.md"
}
```

## Reglas
- No duplicar datos del producto en el código: leerlos de Supabase.
- Usar `OrderForm` (`src/components/landing/order-form.tsx`) para el pedido; no crear otro flujo.
- `product.variants` contiene opciones `{id, name, available}`. `OrderForm` exige elegir `variantId` si hay variantes, marca las agotadas y bloquea el envío si no queda ninguna disponible. Sin variantes, el flujo es el habitual. No duplicar las opciones en el código de la landing.
- Tracking con `trackLandingEvent` (`page_view`, `form_start`); `form_submit` lo registra el servidor.
- Las ofertas por cantidad se declaran en `src/lib/order-pricing.ts`; el servidor valida la cantidad y calcula el total antes de guardar el pedido. No confiar en precios enviados por el cliente.
- Responsive 320–1920, mobile-first, foco visible, `prefers-reduced-motion`.
- No exponer claves privadas; el pedido se crea vía `POST /api/orders`.
- Verificar con `npm run typecheck`, `npm run typecheck:functions`, `npm run build`.
