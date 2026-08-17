import Image from "next/image";
import { notFound } from "next/navigation";
import { getOrderByNumber } from "@/actions/order.actions";
import { OrderTimeline } from "@/components/orders/order-timeline";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/order-status-badge";
import { Separator } from "@/components/ui/separator";
import { formatDateTime, formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: { id: string }; // order number (ORD-XXXXX), never the database id
}

export default async function OrderDetailPage({ params }: PageProps) {
  const order = await getOrderByNumber(params.id);
  // Guest orders (userId null) are not shown here — guests get the
  // order-success page; /orders is for account holders.
  if (!order || order.userId === null) notFound();

  return (
    <div className="container max-w-4xl py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      <div className="grid gap-10 md:grid-cols-[1fr_280px]">
        <div className="rounded-xl border p-6">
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
          <Separator className="my-4" />
          <div className="text-sm">
            <h3 className="mb-1 font-semibold">Shipping address</h3>
            <p className="text-muted-foreground">
              {order.shippingName}
              <br />
              {order.shippingAddress}
              <br />
              {order.shippingCity} {order.shippingPostalCode}
              <br />
              {order.shippingPhone}
            </p>
            <p className="mt-3 text-muted-foreground">
              Payment: {order.paymentMethod === "COD" ? "Cash on Delivery" : "Card (Stripe)"}
            </p>
          </div>
        </div>

        <div className="h-fit rounded-xl border p-6">
          <h2 className="mb-4 font-semibold">Tracking</h2>
          <OrderTimeline status={order.status} history={order.statusHistory} />
        </div>
      </div>
    </div>
  );
}
