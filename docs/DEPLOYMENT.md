# Despliegue de EDrop

Orden recomendado: Supabase → Cloudinary → Resend → Turnstile → Cloudflare Pages → webhook.

## 1. Supabase

### Actualización: variantes de productos

Para una instalación existente, ejecuta `supabase/migrations/20261128000003_product_variants.sql` en el SQL Editor de Supabase **antes de desplegar esta versión**. La migración es aditiva: conserva los productos y pedidos anteriores. Después vuelve a desplegar `notify-order` y Cloudflare Pages/Functions. No habilites variantes hasta que ambos despliegues estén actualizados.

- En crear/editar producto, agrega opciones como `Negro`, `Talla M` o combinaciones `Negro / M`. Todas comparten el precio del producto; no se controla inventario por cantidad.
- Desmarca una opción para agotarla. Si todas están agotadas, se bloquean los pedidos; sin filas, el producto no requiere selección.
- La variante se valida en el formulario, la API y al insertar en PostgreSQL. Los pedidos guardan el nombre de la variante al comprar, aunque luego se cambie o elimine.
- El detalle/listado del pedido, correo y enlaces de WhatsApp incluyen esa selección. Los pedidos antiguos no muestran una variante inventada.
- El formulario muestra un resumen antes de enviar y usa el resumen guardado que devuelve la API al confirmar. `notify-order` vuelve a consultar el pedido por ID para obtener su variante histórica, incluso si el webhook no incluye ese campo. Para actualizar correos y el botón de WhatsApp del correo, hay que volver a desplegar la Edge Function; desplegar Pages por sí solo no la actualiza.
- El JSON de handoff incluye `product.variants` y `variantId` cuando corresponde. Las landings que usan `OrderForm` reciben el selector automáticamente.

Verificación después del despliegue: crea un producto con dos variantes, pide cada una desde su landing y revisa el pedido y el correo. Agota una y confirma que no se puede pedir. Repite con un producto sin variantes.

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Copia `Project URL`, `anon public key` y `service_role key` desde **Project Settings → API**.
3. En **SQL Editor**, ejecuta en orden: `20261126000000_init.sql`, `20261127000000_add_product_videos.sql`, `20261128000000_cleanup_landing_events.sql`, `20261128000001_email_log_unique_sent.sql`, `20261128000002_dashboard_event_stats.sql` y `20261128000003_product_variants.sql`.
4. Para instalaciones con datos de demostración anteriores, ejecuta `20261128000004_retire_demo.sql`. Retira esos registros; si tienen pedidos asociados, conserva su historial y los desactiva.
5. En **Authentication → Providers → Email**, desactiva “Allow new users to sign up”. El panel es solo para el administrador.
6. Crea el usuario administrador en **Authentication → Users → Add user** (email + contraseña).
7. Autoriza el usuario en la allowlist:

```sql
insert into public.admin_users (user_id, email)
select id, email from auth.users where email = 'tu-correo@dominio.com'
on conflict (user_id) do update set email = excluded.email;
```

8. En **Table Editor → settings**, actualiza `notification_email`, `whatsapp_number` y `brand_name`. La fila `id = 1` ya existe.
9. Verifica RLS: con la anon key no deben poder leerse `orders`, `landing_events` ni `email_log`.

### Edge Function de correo

```bash
supabase login
supabase link --project-ref <project-ref>
supabase functions deploy notify-order --no-verify-jwt
supabase secrets set RESEND_API_KEY=re_... RESEND_FROM="EDrop <pedidos@tudominio.com>" WEBHOOK_SECRET=<secreto-largo>
```

`--no-verify-jwt` es necesario porque el webhook de base de datos no envía un JWT de usuario. La función exige el header `x-webhook-secret`.

### Webhook de pedidos

En **Database → Webhooks → Create a new hook**:

- Nombre: `order-created`
- Tabla: `public.orders`
- Evento: `INSERT`
- Tipo: HTTP Request
- URL: `https://<project-ref>.supabase.co/functions/v1/notify-order`
- Método: `POST`
- Header: `x-webhook-secret: <el-mismo-WEBHOOK_SECRET>`

El correo se envía a `settings.notification_email`. Si está vacío, la función responde `skipped` y no envía nada. Los envíos quedan en `email_log`.

## 2. Cloudinary

1. Crea una cuenta y copia **Cloud name**, **API Key** y **API Secret**.
2. No necesitas upload preset: la subida es firmada por `/api/cloudinary-signature`.
3. Configura las tres variables en Cloudflare Pages (runtime) y en `.dev.vars` para local.
4. Si no configuras Cloudinary, el editor permite pegar URLs manualmente.

## 3. Resend

1. Crea una API key.
2. Verifica el dominio desde el que enviarás (`pedidos@tudominio.com`). Para pruebas, Resend solo permite enviar a tu propio correo con su dominio de onboarding.
3. Define `RESEND_API_KEY` y `RESEND_FROM` como secretos de la Edge Function.
4. `RESEND_FROM` debe incluir nombre y correo: `EDrop <pedidos@tudominio.com>`.

## 4. Cloudflare Turnstile (opcional pero recomendado)

1. Crea un widget en **Cloudflare Dashboard → Turnstile**.
2. Agrega el dominio de producción.
3. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` va en el build de Pages.
4. `TURNSTILE_SECRET_KEY` va en las variables runtime de Pages Functions.
5. Si no configuras el site key, el widget no se muestra. Si configuras el secreto, el servidor exige token.

## 5. Cloudflare Pages

### Opción A · Git

1. Sube el repositorio a GitHub/GitLab.
2. En Cloudflare Pages, conecta el repo.
3. Build command: `npm run build`
4. Build output directory: `out`
5. Variable de build: `NODE_VERSION=22`.
6. Agrega las variables de `docs/ENV_VARS.md` en **Settings → Environment variables**. Marca como secretas las que correspondan.

### Opción B · Wrangler

```bash
npm run build
npx wrangler pages project create edrop
npm run deploy:pages
```

El archivo `wrangler.toml` ya declara `pages_build_output_dir = "out"`.

### Variables en Pages

- **Build time**: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.
- **Runtime Functions**: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

Las variables `NEXT_PUBLIC_*` se incrustan en el JavaScript en build; si cambias la anon key, hay que redeployar.

### Dominio

Agrega el dominio en **Pages → Custom domains**. Actualiza `NEXT_PUBLIC_SITE_URL` con `https://tudominio.com` y vuelve a desplegar para que metadatos y canonical usen el dominio correcto.

## 6. Publicar una landing

1. Crea el producto en `/admin/products/new` con imágenes y estado `active`.
2. Copia el JSON del producto desde el listado y entrégalo a Codex junto con `docs/LANDING_SPEC.md`.
3. Codex crea `src/app/(public)/<slug>/page.tsx` (y `layout.tsx` opcional).
4. Ejecuta `npm run build` y despliega.
5. En `/admin/landings`, la landing aparece como “detectada en el código”. Vincúlala al producto y actívala.
6. Activa el switch de publicación. El middleware tarda hasta 30 s en refrescar la caché.

## 7. Verificación posterior al despliegue

- `/admin/login/` permite entrar solo al usuario de `admin_users`.
- `/jbl-xtreme-4/` carga producto, imágenes y formulario cuando la landing está publicada.
- Un pedido de prueba aparece en `/admin/orders`, llega el correo y queda registro en `email_log`.
- Despublicar la landing y recargar: debe responder 404 tras la caché.
- Revisar en Supabase que `landing_events` recibe `page_view`, `form_start` y `form_submit`.
- Probar a 375 px y 1280 px.

## 8. Problemas comunes

| Síntoma | Causa probable |
| --- | --- |
| “Cuenta no administradora” | Falta la fila en `admin_users` para ese `user_id`. |
| La landing carga pero dice “no disponible” | Landing sin publicar, producto inactivo o RLS mal aplicada. |
| `/api/orders` responde 503 | Falta `SUPABASE_SERVICE_ROLE_KEY` en Pages Functions. |
| Cloudinary responde 503 | Faltan las variables de Cloudinary o el usuario no es admin. |
| No llega el correo | Webhook sin header secreto, Resend sin dominio verificado o `notification_email` vacío. |
| El pedido no aparece en el panel | El insert falló; revisar logs de Pages Functions y RLS. |
| El formulario no muestra Turnstile | Falta `NEXT_PUBLIC_TURNSTILE_SITE_KEY` en build. |

## 9. Seguridad

- No expongas `SUPABASE_SERVICE_ROLE_KEY`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY` ni `TURNSTILE_SECRET_KEY` en variables `NEXT_PUBLIC_*`.
- Mantén RLS activa. No crees políticas de insert público en `orders`.
- Rota los secretos si se filtran.
- El webhook debe usar HTTPS y un secreto largo.
- Revisa los logs de Pages Functions y de Supabase después de cada cambio.
