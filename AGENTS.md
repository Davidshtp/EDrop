<!-- BEGIN:edrop-map -->

## EDrop (mapa rápido)

Leer `docs/PLATFORM.md` antes de explorar. Resumen: Next.js 16 estático (`output: "export"`) + Tailwind 4 + Supabase (fuente única) + Cloudflare Pages/Functions + Edge Function `notify-order` (Resend + wa.me). Rutas: `/`→`/admin/login`, `/jbl-xtreme-4` landing, `/admin/(panel)` dashboard/landings/orders/products/settings. Datos: `src/lib/types.ts`, `schemas.ts`, `api/*`; pedidos `POST /api/orders`; tracking `functions/api/track.ts`; Cloudinary en `functions/api/cloudinary-*`. Verificar con `npm run typecheck`, `npm run typecheck:functions`, `npm run build`.

<!-- END:edrop-map -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
