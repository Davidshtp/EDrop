import { createOrderSchema } from "../../src/lib/schemas";
import { getOrderPricing } from "../../src/lib/order-pricing";
import { resolveOrderVariant } from "../../src/lib/variants";
import {
  deviceFromUserAgent,
  jsonResponse,
} from "../_lib/http";
import {
  getPublishedLanding,
  supabaseRest,
} from "../_lib/supabase";
import type { Env } from "../_lib/types";

interface CloudflareRequest extends Request {
  cf?: { country?: string };
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return jsonResponse(
      { error: "La tienda no está configurada. Intenta más tarde." },
      503,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Solicitud inválida." }, 400);
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos del pedido." },
      400,
    );
  }

  const values = parsed.data;

  if (values.website) {
    return jsonResponse({ error: "No pudimos procesar el pedido." }, 400);
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const valid = await verifyTurnstile(
      env,
      values.turnstileToken,
      request.headers.get("CF-Connecting-IP"),
    );
    if (!valid) {
      return jsonResponse(
        { error: "No pudimos verificar la solicitud. Recarga e intenta de nuevo." },
        400,
      );
    }
  }

  try {
    const landing = await getPublishedLanding(env, values.landingSlug);
    if (!landing) {
      return jsonResponse(
        { error: "La landing no está disponible o el producto no está activo." },
        404,
      );
    }

    const selection = resolveOrderVariant(landing.product.variants, values.variantId);
    if (!selection.ok) {
      return jsonResponse({ error: selection.error, field: "variantId" }, 400);
    }

    const quantity = values.quantity ?? 1;
    const pricing = getOrderPricing(
      values.landingSlug,
      landing.product.price_cop,
      quantity,
    );
    if (!pricing) {
      return jsonResponse({ error: "Selecciona una oferta disponible." }, 400);
    }

    const orderResponse = await supabaseRest(
      env,
      "orders?select=id,order_number,product_name_snapshot,product_variant_name_snapshot,quantity,total_cop",
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          product_id: landing.product.id,
          landing_id: landing.id,
          customer_first_name: values.firstName,
          customer_last_name: values.lastName,
          customer_phone: values.phone,
          customer_city: values.city,
          customer_department: values.department,
          customer_address: values.address,
          customer_complement: values.complement?.trim() || null,
          product_name_snapshot: landing.product.name,
          product_price_snapshot: pricing.unitPriceCop,
          product_variant_id: selection.variant?.id ?? null,
          product_variant_name_snapshot: selection.variant?.name ?? null,
          quantity,
          total_cop: pricing.totalCop,
          status: "pending",
        }),
      },
    );

    if (!orderResponse.ok) {
      const detail = await orderResponse.json().catch(() => null) as { code?: string; message?: string } | null;
      console.error("order insert failed", detail);
      if (detail?.code === "23514" && detail.message?.startsWith("VARIANT_")) {
        return jsonResponse({ error: "Las variantes cambiaron. Recarga la página y selecciona una disponible.", field: "variantId" }, 409);
      }
      return jsonResponse(
        { error: "No pudimos registrar el pedido. Intenta de nuevo." },
        500,
      );
    }

    const inserted = (await orderResponse.json()) as {
      id: string;
      order_number: string;
      product_variant_name_snapshot: string | null;
      product_name_snapshot: string;
      quantity: number;
      total_cop: number;
    }[];
    const order = inserted[0];

    if (!order) {
      return jsonResponse(
        { error: "No pudimos registrar el pedido. Intenta de nuevo." },
        500,
      );
    }

    const referrer = request.headers.get("Referer");
    let path: string | null = null;
    if (referrer) {
      try {
        path = new URL(referrer).pathname.slice(0, 300);
      } catch {
        path = null;
      }
    }

    const cf = (request as CloudflareRequest).cf;

    const eventResponse = await supabaseRest(env, "landing_events", {
      method: "POST",
      body: JSON.stringify({
        landing_id: landing.id,
        event_type: "form_submit",
        session_id: values.sessionId || null,
        path,
        referrer: referrer?.slice(0, 500) ?? null,
        utm_source: values.utm?.source ?? null,
        utm_medium: values.utm?.medium ?? null,
        utm_campaign: values.utm?.campaign ?? null,
        utm_content: values.utm?.content ?? null,
        utm_term: values.utm?.term ?? null,
        country: cf?.country ?? null,
        device: deviceFromUserAgent(request.headers.get("User-Agent")),
      }),
    });

    if (!eventResponse.ok) {
      console.error("form_submit event failed", await eventResponse.text());
    }

    return jsonResponse({
      orderNumber: order.order_number,
      variantName: order.product_variant_name_snapshot,
      summary: {
        productName: order.product_name_snapshot,
        variantName: order.product_variant_name_snapshot,
        quantity: order.quantity,
        totalCop: order.total_cop,
      },
    }, 201);
  } catch (error) {
    console.error("order error", error);
    return jsonResponse(
      { error: "No pudimos registrar el pedido. Intenta de nuevo." },
      500,
    );
  }
};

async function verifyTurnstile(
  env: Env,
  token: string | undefined,
  remoteIp: string | null,
): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;

  const form = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
  });
  if (remoteIp) form.set("remoteip", remoteIp);

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: form },
    );
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    console.error("turnstile error", error);
    return false;
  }
}
