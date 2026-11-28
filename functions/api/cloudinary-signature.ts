import { cloudinarySignatureSchema } from "../../src/lib/schemas";
import { sha1Hex } from "../_lib/crypto";
import { getBearerToken, jsonResponse } from "../_lib/http";
import { getAuthUser, isAdmin } from "../_lib/supabase";
import type { Env } from "../_lib/types";

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (
    !env.CLOUDINARY_CLOUD_NAME ||
    !env.CLOUDINARY_API_KEY ||
    !env.CLOUDINARY_API_SECRET
  ) {
    return jsonResponse(
      {
        error:
          "Cloudinary no está configurado. Pega la URL de la imagen manualmente.",
      },
      503,
    );
  }

  const token = getBearerToken(request);
  if (!token) {
    return jsonResponse({ error: "Inicia sesión para subir imágenes." }, 401);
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

  const parsed = cloudinarySignatureSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ error: "Solicitud inválida." }, 400);
  }

  const folder = parsed.data.folder.startsWith("edrop/")
    ? parsed.data.folder
    : "edrop/products";
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sha1Hex(
    `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`,
  );

  return jsonResponse({
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    timestamp,
    signature,
    folder,
  });
};
