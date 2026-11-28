import type { AuthUser, Env } from "./types";
import type { ProductVariant } from "../../src/lib/types";

interface LandingProduct {
  id: string;
  name: string;
  price_cop: number;
  status: string;
  variants?: ProductVariant[];
}

function baseUrl(env: Env): string {
  return env.SUPABASE_URL.replace(/\/$/, "");
}

export async function supabaseRest(
  env: Env,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set("apikey", env.SUPABASE_SERVICE_ROLE_KEY);
  headers.set(
    "Authorization",
    `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
  );
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${baseUrl(env)}/rest/v1/${path}`, { ...init, headers });
}

export async function getAuthUser(
  env: Env,
  accessToken: string,
): Promise<AuthUser | null> {
  const response = await fetch(`${baseUrl(env)}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) return null;

  const user = (await response.json()) as AuthUser;
  return user?.id ? user : null;
}

export async function isAdmin(env: Env, userId: string): Promise<boolean> {
  const response = await supabaseRest(
    env,
    `admin_users?user_id=eq.${encodeURIComponent(userId)}&select=user_id&limit=1`,
  );

  if (!response.ok) return false;

  const rows = (await response.json()) as { user_id: string }[];
  return rows.length > 0;
}

export async function getPublishedLanding(
  env: Env,
  slug: string,
  options: { requireActiveProduct?: boolean } = {},
): Promise<{
  id: string;
  product: LandingProduct;
} | null> {
  const requireActive = options.requireActiveProduct ?? true;
  const select = requireActive
    ? "id,product:products!inner(id,name,price_cop,status,variants)"
    : "id,product:products(id,name,price_cop,status,variants)";
  const filter = requireActive ? "&product.status=eq.active" : "";

  const response = await supabaseRest(
    env,
    `landings?slug=eq.${encodeURIComponent(slug)}&published=eq.true&select=${select}${filter}&limit=1`,
  );

  if (!response.ok) return null;

  const rows = (await response.json()) as {
    id: string;
    product: LandingProduct | LandingProduct[];
  }[];

  const row = rows[0];
  if (!row) return null;

  const product = Array.isArray(row.product) ? row.product[0] : row.product;
  if (!product) return null;

  return { id: row.id, product };
}
