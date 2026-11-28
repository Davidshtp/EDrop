# EDrop — Mapa de plataforma (compacto)

Stack: Next.js 16.4.6 (App Router, `output: "export"`), React 19, Tailwind 4, Zod 4, Supabase JS, Cloudflare Pages + Functions, Supabase Edge Function (Deno) para correo.

## Estructura
- `src/app/page.tsx` → redirige a `/admin/login`.
- `src/app/(public)/jbl-xtreme-4/` → landing pública estática del parlante.
- `src/app/admin/login/` → login Supabase Auth.
- `src/app/admin/(panel)/` → dashboard, landings, orders, products (new/edit), settings.
- `src/components/landing/` → `order-form.tsx`, estilos del formulario y selector de variantes, `turnstile.tsx`.
- `src/components/admin/` → shell, guard, auth-provider, dashboard-chart, funnel-card, landing-metrics, order-detail-dialog, product-editor, stat-card, status-badge.
- `src/components/ui/` → primitivos Radix + CVA.
- `src/lib/` → `types.ts`, `schemas.ts` (Zod), `constants.ts`, `utils.ts` (`formatCOP`, `formatDateTime`), `tracking.ts`, `product-json.ts`, `cloudinary.ts`, `municipalities.{ts,json}` (DANE 1122), `api/*` (dashboard, landings, orders, products, settings, errors), `supabase/client.ts`.
- `functions/` (Cloudflare Pages Functions): `_middleware.ts`, `api/orders.ts` (POST pedido), `api/track.ts`, `api/cloudinary-signature.ts`, `api/cloudinary-delete.ts`, `_lib/*`.
- `supabase/functions/notify-order/index.ts` → correo Resend + mensaje WhatsApp.
- `supabase/migrations/` → `..._init.sql`, `..._add_product_videos.sql`, `..._cleanup_landing_events.sql`, `..._email_log_unique_sent.sql`, `..._dashboard_event_stats.sql`.
- `scripts/` → `generate-landings-manifest.mjs`, `fetch-municipios.mjs`.
- `docs/` → `DEPLOYMENT.md`, `ENV_VARS.md`, `LANDING_SPEC.md`, `PLATFORM.md` (este archivo).

## Flujos clave
- Pedido: `OrderForm` → `POST /api/orders` (Zod + Turnstile + honeypot) → Supabase `orders` (snapshot producto/precio) → webhook → `notify-order` (Resend, email ticket con foto, botón wa.me).
- Tracking: `page_view`/`form_start` cliente, `form_submit` servidor; `getDashboardData(days)` usa RPC `dashboard_event_stats` (fallback a eventos) y agrega por día calendario local y sesiones únicas. Limpieza: `cleanup_landing_events(90)`.
- Productos: editor con Cloudinary (firma en Function, borrado diferido), `videos[]`.
- Variantes: `products.variants[]` (`id`, `name`, `available`), mismo precio del producto; selector en `OrderForm`, validación API + trigger de PostgreSQL, snapshot en pedidos/correos/WhatsApp. Migración `20261128000003_product_variants.sql` antes del despliegue; volver a desplegar `notify-order`.
- Landings: `src/app/(public)/<slug>/page.tsx` + `layout.tsx`, manifest generado, contrato en `docs/LANDING_SPEC.md`.

## Convenciones y límites
- Sin migraciones destructivas; Supabase es la única fuente de verdad (no duplicar datos en el código).
- TypeScript estricto, sin `any`; Zod en cliente y servidor; errores bloqueantes vs advertencias.
- Estático: no usar `dynamicParams` true, no `generateStaticParams` dinámico.
- No exponer service role key; RLS en Supabase.
- Responsive 320–1920, mobile-first, foco visible, `prefers-reduced-motion`.
- Verificar siempre: `npm run typecheck`, `npm run typecheck:functions`, `npm run build` (limpiar `.next` si hay tipos stale).
- Preview local: `npx wrangler pages dev out --port 8788` (build previo). `npm run dev` usa 3000.
