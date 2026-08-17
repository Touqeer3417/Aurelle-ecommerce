import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { OrderTimeline } from "@/components/orders/order-timeline";
import { PaymentStatusBadge } from "@/components/orders/order-status-badge";
import { OrderStatusSelect } from "@/components/admin/order-status-select";
import { getAdminOrder } from "@/actions/admin.actions";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Order details" };

interface PageProps {
  params: { id: string };
}

export default async function AdminOrderDetailPage({ params }: PageProps) {
  const order = await getAdminOrder(params.id);
  if (!order) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed {formatDateTime(order.createdAt)} · {order.paymentMethod === "COD" ? "Cash on Delivery" : "Stripe"}{" "}
            · <PaymentStatusBadge status={order.paymentStatus} />
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">Set status:</span>
          <OrderStatusSelect orderId={order.id} current={order.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="rounded-xl border bg-card p-6">
            <h2 className="mb-4 font-semibold">Items</h2>
            <ul className="space-y-4">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-3 text-sm">
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
                    {item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{item.productName}</p>
                    {item.variantLabel && <p className="text-xs text-muted-foreground">{item.variantLabel}</p>}
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-medium">{formatPrice(item.price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <Separator className="my-4" />
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span>{order.shippingAmount === 0 ? "Free" : formatPrice(order.shippingAmount)}</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-semibold">
                <span>Total</span>
                <span>{formatPrice(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card p-6">
            <h2 className="mb-2 font-semibold">Customer & shipping</h2>
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Customer</p>
                <p className="mt-1">{order.customerName}</p>
                <p className="text-muted-foreground">{order.customerEmail || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Ship to</p>
                <p className="mt-1 text-muted-foreground">
                  {order.shippingName}
                  <br />
                  {order.shippingAddress}
                  <br />
                  {order.shippingCity} {order.shippingPostalCode}
                  <br />
                  {order.shippingPhone}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="h-fit rounded-xl border bg-card p-6">
          <h2 className="mb-4 font-semibold">Timeline</h2>
          <OrderTimeline status={order.status} history={order.statusHistory} />
        </div>
      </div>
    </div>
  );
}
