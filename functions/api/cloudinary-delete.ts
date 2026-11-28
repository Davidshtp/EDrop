import { z } from "zod";

import { cloudinarySignatureSchema } from "../../src/lib/schemas";
import { sha1Hex } from "../_lib/crypto";
import { getBearerToken, jsonResponse } from "../_lib/http";
import { getAuthUser, isAdmin } from "../_lib/supabase";
import type { Env } from "../_lib/types";

const deleteSchema = cloudinarySignatureSchema.extend({
  publicId: z.string().min(1).max(300),
  resourceType: z.enum(["image", "video"]).default("image"),
});

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    return jsonResponse(
      { error: "Cloudinary no está configurado." },
      503,
    );
  }

  const token = getBearerToken(request);
  if (!token) {
    return jsonResponse({ error: "Inicia sesión para borrar imágenes." }, 401);
  }

  const user = await getAuthUser(env, token);
  if (!user) {
    return jsonResponse({ error: "Sesión inválida o expirada." }, 401);
  }

  if (!(await isAdmin(env, user.id))) {
    return jsonResponse({ error: "No tienes permisos de administrador." }, 403);
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Solicitud inválida." }, 400);
  }

  const publicId = parsed.data.publicId;
  const resourceType = parsed.data.resourceType;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sha1Hex(
    `public_id=${publicId}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`,
  );

  const form = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: env.CLOUDINARY_API_KEY,
    signature,
  });

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/destroy`,
    { method: "POST", body: form },
  );

  if (!response.ok) {
    const detail = await response.text();
    console.error("cloudinary destroy failed", response.status, detail);
    return jsonResponse({ error: "Cloudinary rechazó el borrado." }, 502);
  }

  const result = (await response.json()) as { result?: string };
  if (result.result !== "ok" && result.result !== "not found") {
    return jsonResponse({ error: "No se pudo borrar la imagen." }, 502);
  }

  return jsonResponse({ ok: true });
};