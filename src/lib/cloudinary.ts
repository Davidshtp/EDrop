import { getSupabase } from "@/lib/supabase/client";

export type CloudinaryResourceType = "image" | "video";

export interface CloudinaryAsset {
  publicId: string;
  resourceType: CloudinaryResourceType;
}

export interface CloudinaryUpload {
  url: string;
  publicId: string;
}

export async function getAccessToken(): Promise<string> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sesión expirada. Vuelve a iniciar sesión.");
  return token;
}

export async function uploadCloudinary(
  file: File,
  resourceType: CloudinaryResourceType,
  token: string,
): Promise<CloudinaryUpload> {
  const label = resourceType === "video" ? "el video" : "la imagen";

  const signatureResponse = await fetch("/api/cloudinary-signature", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ folder: "edrop/products" }),
  });

  if (!signatureResponse.ok) {
    const payload = (await signatureResponse.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(
      payload?.error ??
        `La subida a Cloudinary no está configurada. Puedes pegar la URL de ${label}.`,
    );
  }

  const signature = (await signatureResponse.json()) as {
    cloudName: string;
    apiKey: string;
    timestamp: number;
    signature: string;
    folder: string;
  };

  const body = new FormData();
  body.append("file", file);
  body.append("api_key", signature.apiKey);
  body.append("timestamp", String(signature.timestamp));
  body.append("signature", signature.signature);
  body.append("folder", signature.folder);

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloudName}/${resourceType}/upload`,
    { method: "POST", body },
  );

  if (!uploadResponse.ok) {
    const detail = await uploadResponse.text().catch(() => "");
    throw new Error(
      `Cloudinary rechazó ${label}: ${detail.slice(0, 300)}`,
    );
  }

  const result = (await uploadResponse.json()) as {
    secure_url: string;
    public_id: string;
  };

  return { url: result.secure_url, publicId: result.public_id };
}

export async function purgeCloudinary(
  assets: CloudinaryAsset[],
  token: string,
): Promise<CloudinaryAsset[]> {
  if (assets.length === 0) return [];

  const failed: CloudinaryAsset[] = [];

  await Promise.all(
    assets.map(async (item) => {
      try {
        const response = await fetch("/api/cloudinary-delete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(item),
        });
        if (!response.ok) failed.push(item);
      } catch {
        failed.push(item);
      }
    }),
  );

  return failed;
}