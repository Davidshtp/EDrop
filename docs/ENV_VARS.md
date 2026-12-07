# Variables de entorno

Nunca subas archivos con valores reales al repositorio. Usa `env.example` como plantilla.

## Frontend · build de Next

Se copian a `.env.local` para desarrollo y se configuran en Cloudflare Pages como variables de build.

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Sí en producción | URL pública, ej. `https://tudominio.com`. Se usa en metadatos. |
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | Project URL de Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí | Anon public key. Es pública, protegida por RLS. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | No | Site key de Turnstile. Si falta, el widget no se muestra. |

El píxel de Meta se activa con `NEXT_PUBLIC_META_PIXEL_ID` (ID numérico público, opcional)
en `.env.local` y en las variables de **build** de Cloudflare Pages. Requiere reconstruir
y desplegar para aplicar cambios. Sin ID válido no carga ni envía eventos.
Ver [configuración y pruebas de Meta](META_PIXEL.md).

## Pages Functions · runtime

Se copian a `.dev.vars` para `wrangler pages dev` y se configuran en Cloudflare Pages como variables de entorno (secretas cuando aplique).

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `SUPABASE_URL` | Sí | Project URL. |
| `SUPABASE_ANON_KEY` | Sí | Anon key, usada para validar JWT de administradores. |
| `SUPABASE_SERVICE_ROLE_KEY` | Sí | Solo servidor. Inserta pedidos y eventos. |
| `TURNSTILE_SECRET_KEY` | No | Si existe, `/api/orders` exige token válido. |
| `CLOUDINARY_CLOUD_NAME` | No | Para subida firmada de imágenes. |
| `CLOUDINARY_API_KEY` | No | Para subida firmada. |
| `CLOUDINARY_API_SECRET` | No | Solo servidor, firma la subida. |

## Supabase Edge Function · notify-order

Se configuran con `supabase secrets set`.

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `RESEND_API_KEY` | Sí | API key de Resend. |
| `RESEND_FROM` | Sí | Remitente verificado, ej. `EDrop <pedidos@tudominio.com>`. |
| `WEBHOOK_SECRET` | Sí | Secreto compartido con el webhook de base de datos. |
| `SUPABASE_URL` | Auto | Supabase la inyecta en Edge Functions. |
| `SUPABASE_SERVICE_ROLE_KEY` | Auto | Supabase la inyecta en Edge Functions. |

## Dónde va cada archivo

| Entorno | Archivo | Variables |
| --- | --- | --- |
| Next local | `.env.local` | `NEXT_PUBLIC_*` |
| Pages Functions local | `.dev.vars` | `SUPABASE_*`, `TURNSTILE_SECRET_KEY`, `CLOUDINARY_*` |
| Cloudflare Pages build | Dashboard → Environment variables | `NEXT_PUBLIC_*` y `NODE_VERSION` |
| Cloudflare Pages runtime | Dashboard → Environment variables | `SUPABASE_*`, `TURNSTILE_SECRET_KEY`, `CLOUDINARY_*` |
| Supabase Edge Functions | `supabase secrets set` | `RESEND_*`, `WEBHOOK_SECRET` |

## Reglas

- Las variables `NEXT_PUBLIC_*` quedan visibles en el navegador. Nunca pongas secretos ahí.
- `SUPABASE_SERVICE_ROLE_KEY` omite RLS: úsala solo en Functions.
- Si rotas la anon key, actualiza build y runtime y vuelve a desplegar.
- No leas ni compartas `.env.local` ni `.dev.vars` en conversaciones o commits.
