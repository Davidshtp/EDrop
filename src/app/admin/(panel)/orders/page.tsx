"use client";

import { Inbox, Search, ShoppingBag } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

import { OrderDetailDialog } from "@/components/admin/order-detail-dialog";
import { OrderStatusBadge } from "@/components/admin/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { getOrder, listOrders } from "@/lib/api/orders";
import { getSettings } from "@/lib/api/settings";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import type { Order, OrderStatus } from "@/lib/types";
import { formatCOP, formatDateTime } from "@/lib/utils";

const PAGE_SIZE = 100;

const FILTERS: { label: string; value: OrderStatus | "all" }[] = [
  { label: "Todos", value: "all" },
  { label: "Pendientes", value: "pending" },
  { label: "Confirmados", value: "confirmed" },
  { label: "Enviados", value: "shipped" },
  { label: "Entregados", value: "delivered" },
  { label: "Cancelados", value: "cancelled" },
];

function OrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id");

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [brandName, setBrandName] = useState("EDrop");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setOffset(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listOrders({ status, search: debouncedSearch, limit: PAGE_SIZE, offset })
      .then((rows) => {
        if (cancelled) return;
        setOrders((current) => (offset === 0 ? rows : [...current, ...rows]));
        setHasMore(rows.length === PAGE_SIZE);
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
  }, [status, debouncedSearch, offset]);

  useEffect(() => {
    getSettings()
      .then((settings) => {
        if (settings?.brand_name) setBrandName(settings.brand_name);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!initialId) return;
    const existing = orders.find((order) => order.id === initialId);
    if (existing) {
      setSelectedOrder(existing);
      setDialogOpen(true);
      return;
    }

    let cancelled = false;
    getOrder(initialId)
      .then((order) => {
        if (!cancelled && order) {
          setSelectedOrder(order);
          setDialogOpen(true);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [initialId, orders]);

  const summary = useMemo(() => {
    const pending = orders.filter((order) => order.status === "pending").length;
    const revenue = orders
      .filter(
        (order) =>
          order.status === "confirmed" ||
          order.status === "shipped" ||
          order.status === "delivered",
      )
      .reduce((total, order) => total + order.total_cop, 0);
    return { pending, revenue };
  }, [orders]);

  function handleOpenChange(open: boolean) {
    setDialogOpen(open);
    if (!open) {
      setSelectedOrder(null);
      if (initialId) router.replace("/admin/orders/");
    }
  }

  function handleUpdated(updated: Order) {
    setOrders((current) =>
      current.map((order) => (order.id === updated.id ? updated : order)),
    );
    setSelectedOrder(updated);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
          <Input
            placeholder="Buscar pedido, cliente o celular…"
            className="pl-10"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Badge variant="warning">{summary.pending} pendientes</Badge>
          <Badge variant="success">{formatCOP(summary.revenue)}</Badge>
        </div>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
                onClick={() => {
                  setStatus(filter.value);
                  setOffset(0);
                }}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              status === filter.value
                ? "border-ink bg-ink text-paper"
                : "border-ink/10 bg-white text-muted hover:border-ink/25 hover:text-ink"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-2xl border border-danger/15 bg-danger/5 p-5 text-sm text-danger">
          <p className="font-semibold">No pudimos cargar los pedidos.</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={debouncedSearch || status !== "all" ? "Sin resultados" : "Aún no hay pedidos"}
          description={
            debouncedSearch || status !== "all"
              ? "Prueba con otro término o cambia el estado."
              : "Cuando un cliente complete el formulario de una landing, el pedido aparecerá aquí."
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-soft md:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-ink/8 bg-paper-2/50 text-[10px] uppercase tracking-[0.14em] text-muted">
                  <th className="px-4 py-3 font-semibold">Pedido</th>
                  <th className="px-4 py-3 font-semibold">Cliente</th>
                  <th className="px-4 py-3 font-semibold">Producto</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/8">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => {
                      setSelectedOrder(order);
                      setDialogOpen(true);
                    }}
                    className="cursor-pointer transition-colors hover:bg-ink/[0.02]"
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-medium">
                        {order.order_number}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium">
                        {order.customer_first_name} {order.customer_last_name}
                      </p>
                      <p className="text-[10px] text-muted">
                        {order.customer_city} · {order.customer_phone}
                      </p>
                    </td>
                    <td className="max-w-[200px] px-4 py-3">
                      <p className="truncate text-xs text-ink/70">
                        {order.product_name_snapshot}
                      </p>
                      {order.product_variant_name_snapshot && <p className="mt-1 text-xs font-medium">{order.product_variant_name_snapshot}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {formatCOP(order.total_cop)}
                    </td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[10px] text-muted">
                      {formatDateTime(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {orders.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => {
                  setSelectedOrder(order);
                  setDialogOpen(true);
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-ink/10 bg-white p-3.5 text-left shadow-soft"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper-2 text-ink/50">
                  <ShoppingBag className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-semibold">
                      {order.order_number}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </span>
                  <span className="mt-1 block truncate text-xs font-medium">
                    {order.customer_first_name} {order.customer_last_name}
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-muted">
                    {order.customer_city} · {formatCOP(order.total_cop)} ·{" "}
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </span>
              </button>
            ))}
          </div>

          {hasMore ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => setOffset((value) => value + PAGE_SIZE)}
              >
                Cargar más pedidos
              </Button>
            </div>
          ) : null}
        </>
      )}

      <OrderDetailDialog
        order={selectedOrder}
        open={dialogOpen}
        onOpenChange={handleOpenChange}
        onUpdated={handleUpdated}
        brandName={brandName}
      />
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <Skeleton className="h-11 w-72 rounded-xl" />
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16 rounded-xl" />
          ))}
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
