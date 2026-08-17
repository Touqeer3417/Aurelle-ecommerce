import type { Metadata } from "next";
import Link from "next/link";
import { PackageOpen, ChevronRight } from "lucide-react";
import { getUserOrders } from "@/actions/order.actions";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/order-status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My orders" };

export default async function OrdersPage() {
  const orders = await getUserOrders();

  return (
    <div className="container max-w-3xl py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">My orders</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title="No orders yet"
          description="When you place an order, it will show up here with live status tracking."
          actionLabel="Start shopping"
          actionHref="/products"
        />
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/orders/${order.orderNumber}`}
                className="flex items-center justify-between gap-4 rounded-xl border p-5 transition-colors hover:bg-muted/40"
              >
                <div>
                  <p className="font-semibold">{order.orderNumber}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {formatDate(order.createdAt)} · {order.itemCount} item{order.itemCount === 1 ? "" : "s"} ·{" "}
                    {formatPrice(order.totalAmount)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end gap-1">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
