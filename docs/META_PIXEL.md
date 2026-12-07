# Píxel de Meta

1. Copiar el ID numérico del píxel/conjunto de datos en Administrador de eventos de Meta.
2. Configurar `NEXT_PUBLIC_META_PIXEL_ID` en `.env.local` para desarrollo y en las variables de build de Cloudflare Pages para producción. Es público; no requiere token de acceso.
3. Reconstruir y desplegar. La variable queda incorporada al JavaScript del build estático.
4. En Meta, usar ese mismo conjunto de datos en la campaña y seleccionar `Purchase` (Compra) como evento de conversión.

## Eventos

- `PageView`: visita a una ruta pública. No se instala en `/admin`.
- `Purchase`: solo después de que `/api/orders` devuelve éxito y el resumen del pedido guardado. Envía total del servidor, moneda `COP`, producto, cantidad y un `eventID` basado en el número de pedido. Repetir la llamada con el mismo pedido no duplica el evento en la página.

Aquí Compra significa **pedido contraentrega recibido**, no pago cobrado ni entrega completada. Los errores de validación, Turnstile y API no generan Compra. No configurar otro evento de Compra sobre el clic del botón, porque duplicaría o contaría pedidos fallidos.

No se pasan nombre, teléfono, dirección ni campos libres como parámetros, y se desactiva `autoConfig`. Mantener desactivadas la coincidencia avanzada automática y las reglas de eventos automáticos en Meta si se quieren conservar solo estos eventos explícitos. El píxel de Meta procesa además URL, cookies y datos técnicos del navegador: no incluir datos personales en URLs o parámetros UTM. Esta integración no añade un gestor de consentimiento.

## Atribución y verificación

El píxel registra visitas y pedidos de todos los canales; Meta determina cuáles atribuye a anuncios. Conservar el `fbclid` que Meta añade a los enlaces. Para el tracking interno existente se pueden usar parámetros del anuncio como `utm_source=facebook&utm_medium=paid_social&utm_campaign={{campaign.id}}&utm_content={{ad.id}}`.

En **Probar eventos** del Administrador de eventos, abrir la landing y comprobar PageView. Enviar un pedido de prueba completo y comprobar una sola Compra con su total y moneda COP. Esto crea un pedido real y puede disparar las notificaciones existentes. Verificar también que un formulario incompleto no genera Compra y que `/admin/login` no inicializa el píxel en una nueva pestaña.

La entrega a Meta depende del navegador, bloqueadores y conectividad. No se implementa Conversions API en esta integración. La recepción y atribución reales deben verificarse con el ID de la cuenta y el sitio desplegado.

Referencias: [instalación oficial](https://developers.facebook.com/documentation/meta-pixel/get-started) y [eventos y parámetros](https://developers.facebook.com/documentation/meta-pixel/reference).
