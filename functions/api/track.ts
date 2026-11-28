import { trackEventSchema } from "../../src/lib/schemas";
import { noContent } from "../_lib/http";
import { supabaseRest } from "../_lib/supabase";
import type { Env } from "../_lib/types";

interface CloudflareRequest extends Request {
  cf?: { country?: string };
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return noContent();
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return noContent();
  }

  const parsed = trackEventSchema.safeParse(body);
  if (!parsed.success) return noContent();

  const event = parsed.data;
  if (event.eventType === "form_submit") return noContent();

  try {
    const landingResponse = await supabaseRest(
      env,
      `landings?slug=eq.${encodeURIComponent(
        event.landingSlug,
      )}&published=eq.true&select=id&limit=1`,
    );
    if (!landingResponse.ok) return noContent();

    const landings = (await landingResponse.json()) as { id: string }[];
    const landing = landings[0];
    if (!landing) return noContent();

    const cf = (request as CloudflareRequest).cf;

    const response = await supabaseRest(env, "landing_events", {
      method: "POST",
      body: JSON.stringify({
        landing_id: landing.id,
        event_type: event.eventType,
        session_id: event.sessionId || null,
        path: event.path?.slice(0, 300) ?? null,
        referrer: event.referrer?.slice(0, 500) ?? null,
        utm_source: event.utm?.source ?? null,
        utm_medium: event.utm?.medium ?? null,
        utm_campaign: event.utm?.campaign ?? null,
        utm_content: event.utm?.content ?? null,
        utm_term: event.utm?.term ?? null,
        country: cf?.country ?? null,
        device: event.device ?? null,
      }),
    });

    if (!response.ok) {
      console.error("track insert failed", await response.text());
    }
  } catch (error) {
    console.error("track error", error);
  }

  return noContent();
};
