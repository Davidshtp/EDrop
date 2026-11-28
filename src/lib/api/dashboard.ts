import { getSupabase } from "@/lib/supabase/client";
import type { Order, OrderStatus } from "@/lib/types";

interface EventRow {
  event_type: "page_view" | "form_start" | "form_submit";
  landing_id: string;
  session_id: string | null;
  created_at: string;
}

interface LandingRow {
  id: string;
  slug: string;
  product: { name: string } | { name: string }[] | null;
}

interface EventStats {
  visits: number;
  formStarts: number;
  formSubmits: number;
  byDay: { date: string; visits: number }[];
  landings: {
    landingId: string;
    visits: number;
    starts: number;
    submits: number;
  }[];
}

export interface LandingPerformance {
  landingId: string;
  slug: string;
  name: string;
  visits: number;
  starts: number;
  submits: number;
  orders: number;
  conversion: number;
}

export interface DashboardData {
  days: number;
  visits: number;
  formStarts: number;
  formSubmits: number;
  orders: Order[];
  revenue: number;
  conversion: number;
  pending: number;
  delivered: number;
  byStatus: Record<OrderStatus, number>;
  byDay: { date: string; label: string; visits: number; orders: number }[];
  landings: LandingPerformance[];
}

const EMPTY_STATUS: Record<OrderStatus, number> = {
  pending: 0,
  confirmed: 0,
  shipped: 0,
  delivered: 0,
  cancelled: 0,
  returned: 0,
};

function dayKey(value: string | Date): string {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function getDashboardData(days = 30): Promise<DashboardData> {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - (days - 1));
  const since = start.toISOString();

  const [ordersResult, landingsResult, statsResult] = await Promise.all([
    getSupabase()
      .from("orders")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: false }),
    getSupabase()
      .from("landings")
      .select("id, slug, product:products(name)"),
    getSupabase().rpc("dashboard_event_stats", { p_days: days }),
  ]);

  if (ordersResult.error) throw ordersResult.error;
  if (landingsResult.error) throw landingsResult.error;

  const orders = (ordersResult.data ?? []) as Order[];
  const landingRows = (landingsResult.data ?? []) as LandingRow[];
  const landingName = (product: LandingRow["product"]): string => {
    if (!product) return "";
    return Array.isArray(product) ? (product[0]?.name ?? "") : product.name;
  };

  let events: EventRow[] = [];
  if (!statsResult.data || statsResult.error) {
    const { data, error } = await getSupabase()
      .from("landing_events")
      .select("event_type, landing_id, session_id, created_at")
      .gte("created_at", since);
    if (error) throw error;
    events = (data ?? []) as EventRow[];
  }

  const stats = statsResult.data as EventStats | null;
  const dayVisitCounts = new Map<string, number>();
  const sessionCounts = new Map<
    string,
    { visits: number; starts: number; submits: number }
  >();
  let visits = 0;
  let formStarts = 0;
  let formSubmits = 0;

  if (stats) {
    visits = stats.visits;
    formStarts = stats.formStarts;
    formSubmits = stats.formSubmits;
    stats.byDay.forEach((day) => dayVisitCounts.set(day.date, day.visits));
    stats.landings.forEach((landing) =>
      sessionCounts.set(landing.landingId, {
        visits: landing.visits,
        starts: landing.starts,
        submits: landing.submits,
      }),
    );
  } else {
    const totalVisits = new Set<string>();
    const totalStarts = new Set<string>();
    const totalSubmits = new Set<string>();
    const daySets = new Map<string, Set<string>>();
    const landingSets = new Map<
      string,
      { visits: Set<string>; starts: Set<string>; submits: Set<string> }
    >();

    const getSets = (landingId: string) => {
      let entry = landingSets.get(landingId);
      if (!entry) {
        entry = { visits: new Set(), starts: new Set(), submits: new Set() };
        landingSets.set(landingId, entry);
      }
      return entry;
    };

    events.forEach((event, index) => {
      const key = event.session_id ?? `anon-${event.landing_id}-${index}`;
      const sets = getSets(event.landing_id);

      if (event.event_type === "page_view") {
        totalVisits.add(key);
        sets.visits.add(key);
        const day = dayKey(event.created_at);
        let bucket = daySets.get(day);
        if (!bucket) {
          bucket = new Set();
          daySets.set(day, bucket);
        }
        bucket.add(key);
        return;
      }

      if (event.event_type === "form_start") {
        totalStarts.add(key);
        sets.starts.add(key);
        return;
      }

      totalSubmits.add(key);
      sets.submits.add(key);
    });

    visits = totalVisits.size;
    formStarts = totalStarts.size;
    formSubmits = totalSubmits.size;
    daySets.forEach((set, key) => dayVisitCounts.set(key, set.size));
    landingSets.forEach((sets, key) =>
      sessionCounts.set(key, {
        visits: sets.visits.size,
        starts: sets.starts.size,
        submits: sets.submits.size,
      }),
    );
  }

  const byStatus = { ...EMPTY_STATUS };
  let revenue = 0;
  for (const order of orders) {
    byStatus[order.status] += 1;
    if (
      order.status === "confirmed" ||
      order.status === "shipped" ||
      order.status === "delivered"
    ) {
      revenue += order.total_cop;
    }
  }

  const byDayMap = new Map<string, { visits: number; orders: number }>();
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    date.setDate(date.getDate() - index);
    byDayMap.set(dayKey(date), { visits: 0, orders: 0 });
  }

  for (const [key, count] of dayVisitCounts) {
    const bucket = byDayMap.get(key);
    if (bucket) bucket.visits = count;
  }

  for (const order of orders) {
    const key = dayKey(order.created_at);
    const bucket = byDayMap.get(key);
    if (bucket) bucket.orders += 1;
  }

  const byDay = Array.from(byDayMap.entries()).map(([date, bucket]) => ({
    date,
    label: new Intl.DateTimeFormat("es-CO", {
      day: "numeric",
      month: "short",
    }).format(new Date(`${date}T12:00:00`)),
    ...bucket,
  }));

  const landingMap = new Map(
    landingRows.map((landing) => [
      landing.id,
      {
        landingId: landing.id,
        slug: landing.slug,
        name: landingName(landing.product) || landing.slug,
        visits: 0,
        starts: 0,
        submits: 0,
        orders: 0,
        conversion: 0,
      } satisfies LandingPerformance,
    ]),
  );

  for (const order of orders) {
    const performance = landingMap.get(order.landing_id);
    if (performance) performance.orders += 1;
  }

  const landings = Array.from(landingMap.values())
    .map((landing) => {
      const counts = sessionCounts.get(landing.landingId);
      const visits = counts?.visits ?? 0;
      return {
        ...landing,
        visits,
        starts: counts?.starts ?? 0,
        submits: counts?.submits ?? 0,
        conversion:
          visits > 0 ? Math.min(100, (landing.orders / visits) * 100) : 0,
      };
    })
    .sort((a, b) => b.orders - a.orders || b.visits - a.visits);

  return {
    days,
    visits,
    formStarts,
    formSubmits,
    orders,
    revenue,
    conversion: visits > 0 ? Math.min(100, (orders.length / visits) * 100) : 0,
    pending: byStatus.pending,
    delivered: byStatus.delivered,
    byStatus,
    byDay,
    landings,
  };
}
