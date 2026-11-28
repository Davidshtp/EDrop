import { Badge } from "@/components/ui/badge";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONE,
  PRODUCT_STATUS_LABELS,
} from "@/lib/constants";
import type { OrderStatus, ProductStatus } from "@/lib/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant={ORDER_STATUS_TONE[status]}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const variant =
    status === "active" ? "success" : status === "draft" ? "warning" : "neutral";
  return <Badge variant={variant}>{PRODUCT_STATUS_LABELS[status]}</Badge>;
}
