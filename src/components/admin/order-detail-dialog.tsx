"use client";

import {
  Check,
  Copy,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Save,
  Truck,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { OrderStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { getErrorMessage } from "@/lib/api/errors";
import { updateOrder } from "@/lib/api/orders";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import type { Order, OrderStatus } from "@/lib/types";
import { formatCOP, formatDateTime } from "@/lib/utils";

interface OrderDetailDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (order: Order) => void;
  brandName?: string;
}

export function OrderDetailDialog({
  order,
  open,
  onOpenChange,
  onUpdated,
  brandName = "EDrop",
}: OrderDetailDialogProps) {
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [guide, setGuide] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!order) return;
    setStatus(order.status);
    setGuide(order.dropi_guide ?? "");
    setNotes(order.admin_notes ?? "");
  }, [order]);

  if (!order) return null;

  const address = [order.customer_address, order.customer_complement]
    .filter(Boolean)
    .join(", ");

  const total = formatCOP(order.total_cop);
  const whatsappMessage = encodeURIComponent(
    `Hola ${order.customer_first_name}, te escribimos de ${brandName} por tu pedido ${order.order_number}.

Confirmamos tu pedido con estos datos:
• Cliente: ${order.customer_first_name} ${order.customer_last_name}
• Celular: ${order.customer_phone}
• Dirección: ${address}
• Ciudad: ${order.customer_city}, ${order.customer_department}
• Producto: ${order.product_name_snapshot}${order.product_variant_name_snapshot ? `\n• Variante: ${order.product_variant_name_snapshot}` : ""}
• Cantidad: ${order.quantity} unidad(es)
• Total: ${total}
• Pago: TOTALMENTE CONTRAENTREGA (pagas al recibir)

¿Está toda la información correcta? Confirma el producto${order.product_variant_name_snapshot ? ` y la variante (${order.product_variant_name_snapshot})` : ""}, las unidades (${order.quantity}), el precio (${total}) y el pago contraentrega. Responde "CONFIRMO" para continuar con el despacho.`,
  );
  const whatsappHref = `https://wa.me/57${order.customer_phone.replace(/\D/g, "")}?text=${whatsappMessage}`;

  async function handleCopyAddress() {
    try {
      await navigator.clipboard.writeText(
        `${order?.customer_first_name} ${order?.customer_last_name} · ${order?.customer_phone}\n${address}, ${order?.customer_city}, ${order?.customer_department}`,
      );
      setCopied(true);
      toast.success("Datos de envío copiados.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No pudimos copiar los datos.");
    }
  }

  async function handleSave() {
    if (!order) return;
    setSaving(true);
    try {
      const updated = await updateOrder(order.id, {
        status,
        dropi_guide: guide.trim() || null,
        admin_notes: notes.trim() || null,
      });
      onUpdated(updated);
      toast.success("Pedido actualizado.");
    } catch (caught) {
      toast.error(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto p-0">
        <div className="border-b border-ink/10 p-5 pr-12 sm:p-6">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
              <DialogTitle className="font-mono text-base">
                {order.order_number}
              </DialogTitle>
              <OrderStatusBadge status={order.status} />
            </div>
            <DialogDescription>
              {formatDateTime(order.created_at)} · {order.product_name_snapshot}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-ink/10 bg-white p-4">
              <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                <User className="size-3" /> Cliente
              </p>
              <p className="text-sm font-semibold">
                {order.customer_first_name} {order.customer_last_name}
              </p>
              <a
                href={`tel:+57${order.customer_phone}`}
                className="mt-1 flex items-center gap-1.5 text-xs text-forest hover:underline"
              >
                <Phone className="size-3" /> {order.customer_phone}
              </a>
            </div>

            <div className="rounded-xl border border-ink/10 bg-white p-4">
              <p className="mb-3 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                <MapPin className="size-3" /> Entrega
              </p>
              <p className="text-xs leading-relaxed text-ink/80">{address}</p>
            </div>
          </div>

          <div className="rounded-xl border border-ink/10 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-lg bg-paper-2 text-ink/60">
                  <Package className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-medium">{order.product_name_snapshot}</p>
                  {order.product_variant_name_snapshot && (
                    <p className="mt-1 text-sm font-semibold">Variante: {order.product_variant_name_snapshot}</p>
                  )}
                  <p className="text-[11px] text-muted">
                    Cantidad: {order.quantity} · Pago contraentrega
                  </p>
                </div>
              </div>
              <p className="text-sm font-semibold">{formatCOP(order.total_cop)}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="order-status">Estado del pedido</Label>
              <Select
                id="order-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as OrderStatus)}
              >
                {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((value) => (
                  <option key={value} value={value}>
                    {ORDER_STATUS_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="dropi-guide">Guía Dropi</Label>
              <div className="relative">
                <Truck className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/60" />
                <Input
                  id="dropi-guide"
                  placeholder="Número de guía"
                  className="pl-10"
                  value={guide}
                  onChange={(event) => setGuide(event.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="order-notes">Notas internas</Label>
            <Textarea
              id="order-notes"
              rows={3}
              placeholder="Ej. Cliente pidió entregar en la tarde. Confirmado por WhatsApp."
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter className="sticky bottom-0 border-t border-ink/10 bg-paper/95 p-4 backdrop-blur sm:px-6">
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={whatsappHref} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-3.5 text-success" /> WhatsApp
                </a>
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => void handleCopyAddress()}>
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                Copiar dirección
              </Button>
            </div>
            <Button type="button" variant="lime" size="sm" onClick={() => void handleSave()} disabled={saving}>
              {saving ? <Spinner /> : <Save className="size-3.5" />}
              Guardar cambios
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
