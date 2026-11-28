"use client";

import {
  ArrowUpRight,
  Banknote,
  Eye,
  Inbox,
  PackagePlus,
  Plus,
  ShoppingBag,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { DashboardChart } from "@/components/admin/dashboard-chart";
import { FunnelCard } from "@/components/admin/funnel-card";
import { StatCard } from "@/components/admin/stat-card";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardData, type DashboardData } from "@/lib/api/dashboard";
import { getErrorMessage } from "@/lib/api/errors";
import { formatCOP, formatDateTime } from "@/lib/utils";

const RANGES = [
  { label: "Hoy", value: 1 },
  { label: "7 días", value: 7 },
  { label: "30 días", value: 30 },
  { label: "90 días", value: 90 },
] as const;

export default function DashboardPage() {
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = useCallback(() => setRefreshKey((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getDashboardData(days)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((caught) => {
        if (!cancelled) setError(getErrorMessage(caught));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [days, refreshKey]);

  const chartData = data?.byDay ?? [];
  const recentOrders = data?.orders.slice(0, 6) ?? [];
  const topLandings = data?.landings.slice(0, 4) ?? [];
  const isEmpty = !loading && data && data.orders.length === 0 && data.visits === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-ink/10 bg-white p-1 shadow-soft">
          {RANGES.map((range) => (
            <button
              key={range.value}
              type="button"
              onClick={() => setDays(range.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                days === range.value
                  ? "bg-ink text-paper"
                  : "text-muted hover:text-ink"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={reload} disabled={loading}>
            Actualizar
          </Button>
          <Button asChild size="sm" variant="lime">
            <Link href="/admin/products/new/">
              <Plus className="size-4" /> Nuevo producto
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-danger/15 bg-danger/5 p-5 text-sm text-danger">
          <p className="font-semibold">No pudimos cargar el panel.</p>
          <p className="mt-1 text-xs leading-relaxed">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={reload}>
            Reintentar
          </Button>
        </div>
      ) : null}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard
              label="Pedidos"
              value={data.orders.length.toLocaleString("es-CO")}
              hint={`${data.pending} pendientes de confirmar`}
              icon={ShoppingBag}
              tone="dark"
              className="col-span-2 lg:col-span-1"
            />
            <StatCard
              label="Visitas únicas"
              value={data.visits.toLocaleString("es-CO")}
              hint={`${data.formStarts} formularios iniciados`}
              icon={Eye}
            />
            <StatCard
              label="Conversión"
              value={`${data.conversion.toFixed(1)}%`}
              hint={`${data.formSubmits} envíos registrados`}
              icon={Target}
            />
            <StatCard
              label="Ingresos"
              value={formatCOP(data.revenue)}
              hint={`${data.delivered} pedidos entregados`}
              icon={Banknote}
              tone="lime"
              className="col-span-2 lg:col-span-1"
            />
          </div>

          {isEmpty ? (
            <Card className="overflow-hidden">
              <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
                <div className="p-6 sm:p-8">
                  <Badge variant="lime">Primer arranque</Badge>
                  <h2 className="mt-4 font-display text-3xl tracking-tight">
                    Tu operación empieza con un producto.
                  </h2>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                    Crea el producto, copia su JSON y pásalo a Codex con el contrato
                    de landing. Cuando la landing exista, publícala desde aquí.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Button asChild variant="lime">
                      <Link href="/admin/products/new/">
                        <PackagePlus className="size-4" /> Crear producto
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/admin/landings/">
                        Ver landings <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
                <div className="border-t border-ink/10 bg-paper-2/60 p-6 md:border-l md:border-t-0">
                  <ol className="space-y-4">
                    {[
                      "Crea el producto y sube sus imágenes a Cloudinary.",
                      "Copia el JSON y genera la landing con tu IA.",
                      "Publica, recibe pedidos y confirma por WhatsApp.",
                    ].map((step, index) => (
                      <li key={step} className="flex gap-3">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-lime">
                          {index + 1}
                        </span>
                        <p className="pt-0.5 text-xs leading-relaxed text-ink/65">
                          {step}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
              <Card>
                <CardHeader className="flex-row items-start justify-between">
                  <div>
                    <CardTitle>Actividad</CardTitle>
                    <p className="mt-1 text-xs text-muted">
                      {days === 1
                        ? "Visitas y pedidos de hoy."
                        : `Visitas y pedidos de los últimos ${days} días.`}
                    </p>
                  </div>
                  <Badge variant="outline">
                    <TrendingUp className="size-3" /> {days === 1 ? "Hoy" : `${days}d`}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <DashboardChart data={chartData} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Embudo</CardTitle>
                  <p className="mt-1 text-xs text-muted">
                    De la visita al pedido confirmado.
                  </p>
                </CardHeader>
                <CardContent>
                  <FunnelCard
                    visits={data.visits}
                    formStarts={data.formStarts}
                    formSubmits={data.formSubmits}
                    orders={data.orders.length}
                  />
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Últimos pedidos</CardTitle>
                  <p className="mt-1 text-xs text-muted">
                    Los más recientes de todo el catálogo.
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/orders/">
                    Ver todos <ArrowUpRight className="size-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {recentOrders.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="Aún no hay pedidos"
                    description="Cuando alguien complete una landing, el pedido aparecerá aquí y te llegará un correo."
                    className="py-10"
                  />
                ) : (
                  <div className="divide-y divide-ink/8">
                    {recentOrders.map((order) => (
                      <Link
                        key={order.id}
                        href={`/admin/orders/?id=${order.id}`}
                        className="flex items-center gap-3 py-3 transition-colors hover:bg-ink/[0.02]"
                      >
                        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-paper-2 text-[10px] font-bold text-ink/60">
                          {order.customer_first_name[0]}
                          {order.customer_last_name[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">
                            {order.customer_first_name} {order.customer_last_name}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {order.order_number} · {order.customer_city}
                          </p>
                        </div>
                        <div className="hidden text-right sm:block">
                          <p className="text-xs font-semibold">
                            {formatCOP(order.total_cop)}
                          </p>
                          <p className="text-[10px] text-muted">
                            {formatDateTime(order.created_at)}
                          </p>
                        </div>
                        <OrderStatusBadge status={order.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Landings</CardTitle>
                  <p className="mt-1 text-xs text-muted">Rendimiento por página.</p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/landings/">
                    Gestionar <ArrowUpRight className="size-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {topLandings.length === 0 ? (
                  <EmptyState
                    icon={Sparkles}
                    title="Sin landings activas"
                    description="Crea un producto y publica su landing para empezar a medir."
                    className="py-10"
                  />
                ) : (
                  <div className="space-y-4">
                    {topLandings.map((landing) => (
                      <div key={landing.landingId}>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium">
                              {landing.name}
                            </p>
                            <p className="truncate text-[10px] text-muted">
                              /{landing.slug}
                            </p>
                          </div>
                          <p className="shrink-0 text-xs font-semibold tabular-nums">
                            {landing.orders} pedidos
                          </p>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-ink/6">
                          <div
                            className="h-full rounded-full bg-lime-strong"
                            style={{
                              width: `${Math.min(100, Math.max(landing.conversion, 2))}%`,
                            }}
                          />
                        </div>
                        <div className="mt-1 flex justify-between text-[10px] text-muted">
                          <span>{landing.visits} visitas</span>
                          <span>{landing.conversion.toFixed(1)}% conv.</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-36 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
