import { getSupabase } from "@/lib/supabase/client";
import { productSchema, type ProductInput } from "@/lib/schemas";
import type { Product } from "@/lib/types";

export async function listProducts(): Promise<Product[]> {
  const { data, error } = await getSupabase()
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Product[];
}

export async function getProduct(id: string): Promise<Product | null> {
  const { data, error } = await getSupabase()
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return (data as Product | null) ?? null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await getSupabase()
    .from("products")
    .insert(productSchema.parse(input))
    .select("*")
    .single();

  if (error) throw error;
  return data as Product;
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<Product> {
  const { data, error } = await getSupabase()
    .from("products")
    .update(productSchema.parse(input))
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Product;
}

export async function updateProductStatus(
  id: string,
  status: Product["status"],
): Promise<void> {
  const { error } = await getSupabase()
    .from("products")
    .update({ status })
    .eq("id", id);

  if (error) throw error;
}

export async function deleteProduct(id: string): Promise<void> {
  const { error } = await getSupabase().from("products").delete().eq("id", id);
  if (error) throw error;
}
