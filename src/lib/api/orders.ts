import { getSupabase } from "@/lib/supabase/client";
import type { Order, OrderStatus } from "@/lib/types";

export interface OrderFilters {
  status?: OrderStatus | "all";
  search?: string;
  limit?: number;
  offset?: number;
}

function sanitizeSearchTerm(value: string): string {
  return value
    .trim()
    .slice(0, 60)
    .replace(/[,()%\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function listOrders(filters: OrderFilters = {}): Promise<Order[]> {
  const limit = filters.limit ?? 100;
  const offset = filters.offset ?? 0;
  let query = getSupabase()
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.search?.trim()) {
    const term = sanitizeSearchTerm(filters.search);
    if (term) {
      query = query.or(
        `order_number.ilike.%${term}%,customer_first_name.ilike.%${term}%,customer_last_name.ilike.%${term}%,customer_phone.ilike.%${term}%`,
      );
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await getSupabase()
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return (data as Order | null) ?? null;
}

export async function updateOrder(
  id: string,
  input: Partial<Pick<Order, "status" | "dropi_guide" | "admin_notes">>,
): Promise<Order> {
  const { data, error } = await getSupabase()
    .from("orders")
    .update(input)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Order;
}
