# EDrop

Sistema de landings de contraentrega para vender **un producto por página**. Incluye panel administrativo, pedidos, analítica, correos transaccionales y publicación de landings sobre Cloudflare Pages.

## Stack

- **Next.js 16** con App Router, TypeScript estricto y Tailwind CSS 4.
- **Supabase** (Postgres, Auth, RLS y Edge Functions) para datos, administración y webhooks.
- **Cloudflare Pages + Pages Functions** para hosting gratuito, APIs y control de publicación.
- **Cloudinary** para imágenes y videos de producto.
- **Resend** para el correo de pedido nuevo.
- **Cloudflare Turnstile** opcional para proteger el formulario.

## Arquitectura

```
src/app/(public)/<slug>/   Landing pública (export estático por slug)
src/app/admin/             Panel SPA protegido con Supabase Auth
src/components/landing/    Vista de landing y formulario de pedido
src/components/admin/      Shell, editor de producto, pedidos, etc.
src/lib/                   Tipos, schemas, API Supabase y utilidades
functions/                 Pages Functions: /api/orders, /api/track, firma Cloudinary y middleware
supabase/migrations/       Esquema, RLS y triggers
supabase/functions/        Edge Function notify-order (Resend)
scripts/                   Generador del manifiesto de landings
docs/                      Contrato de landings, despliegue y variables
```

La landing es HTML estático. Los datos del producto (nombre, precio, descripción, imágenes) se leen **en vivo** desde Supabase con la anon key y RLS. Publicar/despublicar no requiere redeploy; agregar o quitar una landing sí.

## Inicio local

```bash
npm install
```

1. Copia las variables de `docs/ENV_VARS.md` a `.env.local` (frontend) y a `.dev.vars` (Pages Functions).
2. Crea el proyecto en Supabase y ejecuta `supabase/migrations/20261126000000_init.sql`, `20261127000000_add_product_videos.sql`, `20261128000000_cleanup_landing_events.sql`, `20261128000001_email_log_unique_sent.sql` y `20261128000002_dashboard_event_stats.sql` en el SQL Editor.
3. Opcional: ejecuta `supabase/seed.sql` para tener el producto y la landing `/ejemplo/`.
4. Crea tu usuario en Supabase Auth y agrégalo a `admin_users` (ver `docs/DEPLOYMENT.md`).
5. Configura Cloudinary, Resend y Turnstile según `docs/DEPLOYMENT.md`.

```bash
npm run dev
```

No se inicia ningún servidor automáticamente desde este repositorio. Ejecuta el comando cuando quieras probar.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Genera el manifiesto y levanta Next en desarrollo. |
| `npm run build` | Genera el manifiesto y construye el export estático en `out/`. |
| `npm run typecheck` | TypeScript del frontend. |
| `npm run typecheck:functions` | TypeScript de Pages Functions. |
| `npm run landings:manifest` | Escanea `src/app/(public)/*/page.tsx`. |
| `npm run preview:pages` | Sirve `out/` con Pages Functions usando Wrangler. |
| `npm run deploy:pages` | Publica `out/` en Cloudflare Pages. |

## Documentación

- [`docs/LANDING_SPEC.md`](docs/LANDING_SPEC.md): contrato para crear landings con IA o a mano.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md): Supabase, Cloudflare, Cloudinary, Resend y webhook.
- [`docs/ENV_VARS.md`](docs/ENV_VARS.md): variables de entorno y dónde van.

## Seguridad

- RLS deny-by-default. El público solo lee landings publicadas y productos activos.
- Los pedidos y eventos se insertan únicamente desde Pages Functions con `service_role`.
- El panel usa Supabase Auth y una allowlist en `admin_users`.
- El formulario incluye honeypot y Turnstile opcional.
- Los secretos viven en Cloudflare/Supabase, nunca en el cliente ni en el repositorio.
