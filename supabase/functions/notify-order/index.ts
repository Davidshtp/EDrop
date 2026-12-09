import { createClient } from "npm:@supabase/supabase-js@2";

interface OrderRecord {
  id: string;
  product_id: string;
  order_number: string;
  customer_first_name: string;
  customer_last_name: string;
  customer_phone: string;
  customer_city: string;
  customer_department: string;
  customer_address: string;
  customer_complement: string | null;
  product_name_snapshot: string;
  product_price_snapshot: number;
  product_variant_name_snapshot?: string | null;
  quantity: number;
  total_cop: number;
  created_at: string;
}

interface WebhookPayload {
  type?: string;
  table?: string;
  record?: OrderRecord;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-webhook-secret",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const webhookSecret = Deno.env.get("WEBHOOK_SECRET");
  if (
    webhookSecret &&
    request.headers.get("x-webhook-secret") !== webhookSecret
  ) {
    return json({ error: "Unauthorized" }, 401);
  }

  let payload: WebhookPayload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const webhookOrder = payload.record;
  if (!webhookOrder?.id) {
    return json({ error: "Missing order record" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM");

  if (!supabaseUrl || !serviceKey) {
    return json({ error: "Supabase env missing" }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Always use the persisted snapshot, including when the webhook omitted fields.
  const { data: storedOrder, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", webhookOrder.id)
    .maybeSingle();
  if (orderError || !storedOrder) {
    console.error("order lookup failed", orderError);
    return json({ error: "Could not load saved order" }, 503);
  }
  const order = storedOrder as OrderRecord;

  const { data: existing } = await supabase
    .from("email_log")
    .select("id")
    .eq("order_id", order.id)
    .eq("status", "sent")
    .limit(1)
    .maybeSingle();

  if (existing) {
    return json({ skipped: "already_notified" });
  }

  const { data: settings, error: settingsError } = await supabase
    .from("settings")
    .select("notification_email, brand_name, whatsapp_number")
    .eq("id", 1)
    .maybeSingle();

  if (settingsError) {
    console.error("settings lookup failed", settingsError);
  }

  const recipient = settings?.notification_email?.trim();
  if (!recipient) {
    return json({ skipped: "no_notification_email" });
  }

  const brand = settings?.brand_name?.trim() || "EDrop";
  const whatsappNumber = settings?.whatsapp_number?.trim() || "";
  const subject = `Nuevo pedido ${order.order_number} · ${order.product_name_snapshot}${order.product_variant_name_snapshot ? ` · ${order.product_variant_name_snapshot}` : ""}`;

  let imageUrl: string | null = null;
  if (order.product_id) {
    const { data: product } = await supabase
      .from("products")
      .select("images")
      .eq("id", order.product_id)
      .maybeSingle();
    const images = (product?.images as { url?: string }[] | null) ?? [];
    imageUrl = images[0]?.url ?? null;
  }

  const html = buildHtml(order, brand, imageUrl, whatsappNumber);

  if (!resendKey || !from) {
    await logEmail(supabase, order.id, recipient, subject, "failed", "RESEND_API_KEY o RESEND_FROM no configurados.");
    return json({ error: "Resend env missing" }, 500);
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [recipient],
        subject,
        html,
        text: buildText(order, brand, whatsappNumber),
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("resend error", response.status, detail);
      await logEmail(
        supabase,
        order.id,
        recipient,
        subject,
        "failed",
        `Resend ${response.status}: ${detail.slice(0, 500)}`,
      );
      return json({ error: "Resend failed" }, 502);
    }

    await logEmail(supabase, order.id, recipient, subject, "sent", null);
    return json({ sent: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("resend exception", message);
    await logEmail(supabase, order.id, recipient, subject, "failed", message);
    return json({ error: "Resend exception" }, 502);
  }
});

async function logEmail(
  supabase: ReturnType<typeof createClient>,
  orderId: string,
  recipient: string,
  subject: string,
  status: "sent" | "failed",
  error: string | null,
) {
  const { error: logError } = await supabase.from("email_log").insert({
    order_id: orderId,
    recipient,
    subject,
    status,
    error,
  });
  if (logError && logError.code !== "23505") {
    console.error("email_log insert failed", logError);
  }
}

function buildHtml(
  order: OrderRecord,
  brand: string,
  imageUrl: string | null,
  whatsappNumber: string,
): string {
  const name = `${order.customer_first_name} ${order.customer_last_name}`;
  const total = formatCop(order.total_cop);
  const unit = formatCop(order.total_cop / order.quantity);
  const regularLineTotalCop = order.product_price_snapshot * order.quantity;
  const savingsCop = Math.max(regularLineTotalCop - order.total_cop, 0);
  const lineTotal = formatCop(order.total_cop);
  const savingsLine = savingsCop > 0
    ? `• Ahorro por oferta: ${formatCop(savingsCop)}\n`
    : "";
  const address = `${order.customer_address}${
    order.customer_complement ? `, ${order.customer_complement}` : ""
  }`;
  const cityLine = `${order.customer_city}, ${order.customer_department}`;
  const phoneDigits = order.customer_phone.replace(/\D/g, "");
  const whatsappMessage = `Hola ${order.customer_first_name}, te escribimos de ${brand} por tu pedido ${order.order_number}.

Confirmamos tu pedido con estos datos:
• Cliente: ${name}
• Celular: ${order.customer_phone}
• Dirección: ${address}
• Ciudad: ${cityLine}
• Producto: ${order.product_name_snapshot}${order.product_variant_name_snapshot ? `\n• Variante: ${order.product_variant_name_snapshot}` : ""}
• Cantidad: ${order.quantity} unidad(es)
${savingsLine}• Total: ${total}
• Pago: TOTALMENTE CONTRAENTREGA (pagas al recibir)

¿Está toda la información correcta? Confirma el producto${order.product_variant_name_snapshot ? ` y la variante (${order.product_variant_name_snapshot})` : ""}, las unidades (${order.quantity}), el precio (${total}) y el pago contraentrega. Responde "CONFIRMO" para continuar con el despacho.`;
  const whatsapp = `https://wa.me/57${phoneDigits}?text=${encodeURIComponent(
    whatsappMessage,
  )}`;
  const created = new Date(order.created_at).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const productBlock = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr>
        <td width="104" valign="top" style="padding:0;">
          ${
            imageUrl
              ? `<img src="${escapeHtml(
                  imageUrl,
                )}" alt="${escapeHtml(
                  order.product_name_snapshot,
                )}" width="104" style="display:block;width:104px;height:104px;object-fit:cover;border-radius:12px;border:1px solid #e7e7e4;" />`
              : `<div style="width:104px;height:104px;border-radius:12px;background:#f5f5f4;border:1px solid #e7e7e4;"></div>`
          }
        </td>
        <td valign="top" style="padding:2px 0 0 16px;font-family:Arial,Helvetica,sans-serif;">
          <p style="margin:0;font-size:15px;font-weight:700;color:#0a0a0a;">${escapeHtml(
            order.product_name_snapshot,
          )}</p>
          <p style="margin:6px 0 0;font-size:13px;color:#6b6b6b;">Cantidad: ${order.quantity}</p>
          ${order.product_variant_name_snapshot ? `<p style="margin:6px 0 0;font-size:13px;font-weight:700;color:#0a0a0a;">Variante: ${escapeHtml(order.product_variant_name_snapshot)}</p>` : ""}
          <p style="margin:4px 0 0;font-size:13px;color:#6b6b6b;">${unit} c/u${savingsCop > 0 ? " (precio del combo)" : ""}</p>
          ${savingsCop > 0 ? `<p style="margin:4px 0 0;font-size:13px;color:#6b6b6b;">Ahorro por oferta: ${formatCop(savingsCop)}</p>` : ""}
        </td>
        <td valign="bottom" align="right" style="padding:0;font-family:Arial,Helvetica,sans-serif;">
          <p style="margin:0;font-size:15px;font-weight:700;color:#0a0a0a;">${lineTotal}</p>
        </td>
      </tr>
    </table>`;

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#0a0a0a;-webkit-text-size-adjust:100%;">
    <div style="max-width:600px;margin:0 auto;padding:28px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#ffffff;border:1px solid #e7e7e4;border-radius:16px;overflow:hidden;">
        <tr>
          <td style="padding:22px 24px 18px;border-bottom:1px solid #e7e7e4;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td valign="middle">
                  <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#6b6b6b;">${escapeHtml(
                    brand,
                  )} · Nuevo pedido</p>
                  <h1 style="margin:8px 0 0;font-size:24px;line-height:1.1;font-weight:700;color:#0a0a0a;">${escapeHtml(
                    order.order_number,
                  )}</h1>
                  <p style="margin:6px 0 0;font-size:12px;color:#6b6b6b;">${escapeHtml(
                    created,
                  )}</p>
                </td>
                <td valign="top" align="right">
                  <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:#fff7e6;color:#a16207;font-size:11px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;">Pendiente</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 24px;border-bottom:1px solid #e7e7e4;">${productBlock}</td>
        </tr>
        <tr>
          <td style="padding:22px 24px;">
            <p style="margin:0 0 12px;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#6b6b6b;">Datos de envío</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
              <tr>
                <td width="42%" valign="top" style="padding:6px 0;color:#6b6b6b;">Cliente</td>
                <td valign="top" style="padding:6px 0;text-align:right;font-weight:700;color:#0a0a0a;">${escapeHtml(
                  name,
                )}</td>
              </tr>
              <tr>
                <td valign="top" style="padding:6px 0;color:#6b6b6b;">Celular</td>
                <td valign="top" style="padding:6px 0;text-align:right;"><a href="${whatsapp}" style="color:#2f63d6;font-weight:700;text-decoration:none;">${escapeHtml(
                  order.customer_phone,
                )}</a></td>
              </tr>
              <tr>
                <td valign="top" style="padding:6px 0;color:#6b6b6b;">Dirección</td>
                <td valign="top" style="padding:6px 0;text-align:right;color:#0a0a0a;">${escapeHtml(
                  address,
                )}</td>
              </tr>
              <tr>
                <td valign="top" style="padding:6px 0;color:#6b6b6b;">Ciudad</td>
                <td valign="top" style="padding:6px 0;text-align:right;color:#0a0a0a;">${escapeHtml(
                  cityLine,
                )}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 24px;background:#f9f9f8;border-top:1px solid #e7e7e4;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
              <tr>
                <td valign="middle" style="font-size:13px;color:#6b6b6b;">Total contraentrega</td>
                <td valign="middle" align="right" style="font-size:20px;font-weight:700;color:#0a0a0a;">${total}</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 24px;">
            <a href="${whatsapp}" style="display:block;text-align:center;padding:13px 18px;border-radius:999px;background:#4f86f7;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Confirmar por WhatsApp</a>
            <p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#6b6b6b;text-align:center;">Confirma el pedido antes de generar la guía en Dropi. El pago se recibe contraentrega.</p>
          </td>
        </tr>
      </table>
      <p style="margin:16px 0 0;text-align:center;font-size:10px;color:#9aa19c;">Correo automático de ${escapeHtml(
        brand,
      )}. No responder.</p>
      ${
        whatsappNumber
          ? `<p style="margin:6px 0 0;text-align:center;font-size:10px;color:#9aa19c;">WhatsApp del negocio: ${escapeHtml(
              whatsappNumber,
            )}</p>`
          : ""
      }
    </div>
  </body>
</html>`;
}

function buildText(
  order: OrderRecord,
  brand: string,
  whatsappNumber: string,
): string {
  const total = formatCop(order.total_cop);
  const savingsCop = Math.max(
    order.product_price_snapshot * order.quantity - order.total_cop,
    0,
  );
  return [
    `${brand} · Nuevo pedido ${order.order_number}`,
    `Producto: ${order.product_name_snapshot}`,
    ...(order.product_variant_name_snapshot ? [`Variante: ${order.product_variant_name_snapshot}`] : []),
    `Cantidad: ${order.quantity} unidad(es)`,
    `Precio por unidad: ${formatCop(order.total_cop / order.quantity)}${savingsCop > 0 ? " (precio del combo)" : ""}`,
    ...(savingsCop > 0 ? [`Ahorro por oferta: ${formatCop(savingsCop)}`] : []),
    `Cliente: ${order.customer_first_name} ${order.customer_last_name}`,
    `Celular: ${order.customer_phone}`,
    `Dirección: ${order.customer_address}${
      order.customer_complement ? `, ${order.customer_complement}` : ""
    }`,
    `Ciudad: ${order.customer_city}, ${order.customer_department}`,
    `Total: ${total}`,
    "Pago: TOTALMENTE CONTRAENTREGA (pagas al recibir).",
    whatsappNumber ? `WhatsApp del negocio: ${whatsappNumber}` : "",
    "",
    `¿Está toda la información correcta? Confirma el producto${order.product_variant_name_snapshot ? ` y la variante (${order.product_variant_name_snapshot})` : ""}, las unidades (${order.quantity}), el precio (${total}) y el pago contraentrega. Responde "CONFIRMO" para continuar con el despacho.`,
  ].join("\n");
}

function formatCop(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[character] ?? character;
  });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
