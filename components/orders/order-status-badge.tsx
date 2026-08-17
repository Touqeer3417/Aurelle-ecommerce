import { Badge } from "@/components/ui/badge";
import type { OrderStatus, PaymentStatus } from "@/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const variant =
    status === "DELIVERED"
      ? "success"
      : status === "SHIPPED"
        ? "info"
        : status === "CONFIRMED"
          ? "default"
          : status === "CANCELLED"
            ? "destructive"
            : "warning";
  return <Badge variant={variant}>{status}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const variant =
    status === "PAID" ? "success" : status === "PENDING" ? "warning" : status === "REFUNDED" ? "muted" : "destructive";
  return <Badge variant={variant}>{status}</Badge>;
}
