import { getSupabase } from "@/lib/supabase/client";
import { landingSchema } from "@/lib/schemas";
import type { Landing, LandingWithProduct } from "@/lib/types";

export async function listLandings(): Promise<LandingWithProduct[]> {
  const { data, error } = await getSupabase()
    .from("landings")
    .select("*, product:products(*)")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as LandingWithProduct[];
}

export async function getLandingBySlug(
  slug: string,
): Promise<LandingWithProduct | null> {
  const { data, error } = await getSupabase()
    .from("landings")
    .select("*, product:products!inner(*)")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error) throw error;
  return (data as LandingWithProduct | null) ?? null;
}

export async function getLandingForProduct(
  productId: string,
): Promise<Landing | null> {
  const { data, error } = await getSupabase()
    .from("landings")
    .select("*")
    .eq("product_id", productId)
    .maybeSingle();

  if (error) throw error;
  return (data as Landing | null) ?? null;
}

export async function createLanding(input: {
  product_id: string;
  slug: string;
  published: boolean;
}): Promise<Landing> {
  const parsed = landingSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? "Datos de landing inválidos.");
  }

  const { data, error } = await getSupabase()
    .from("landings")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error) throw error;
  return data as Landing;
}

export async function updateLanding(
  id: string,
  input: Partial<Pick<Landing, "slug" | "published">>,
): Promise<Landing> {
  if (input.slug !== undefined) {
    const parsed = landingSchema.pick({ slug: true }).safeParse(input);
    if (!parsed.success) {
      throw new Error(
        parsed.error.issues[0]?.message ?? "Datos de landing inválidos.",
      );
    }
  }

  const { data, error } = await getSupabase()
    .from("landings")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Landing;
}

export async function upsertLandingForProduct(input: {
  product_id: string;
  slug: string;
  published: boolean;
}): Promise<Landing> {
  const existing = await getLandingForProduct(input.product_id);

  if (existing) {
    return updateLanding(existing.id, {
      slug: input.slug,
      published: input.published,
    });
  }

  return createLanding(input);
}