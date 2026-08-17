import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/order-status-badge";
import { getOrderByNumber } from "@/actions/order.actions";
import { formatPrice } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: { order?: string };
}

export default async function OrderSuccessPage({ searchParams }: PageProps) {
  if (!searchParams.order) notFound();
  const order = await getOrderByNumber(searchParams.order);
  if (!order) notFound();

  return (
    <div className="container max-w-2xl py-16">
      <div className="flex flex-col items-center text-center">
        <CheckCircle2 className="h-14 w-14 text-emerald-600" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Thank you for your order</h1>
        <p className="mt-2 text-muted-foreground">
          Order <span className="font-semibold text-foreground">{order.orderNumber}</span> is confirmed.
          {order.paymentMethod === "COD"
            ? " You'll pay in cash on delivery."
            : order.paymentStatus === "PAID"
              ? " Your payment has been received."
              : " We'll confirm your payment shortly."}
        </p>
        <div className="mt-3 flex gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      <div className="mt-10 rounded-xl border p-6">
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-3 text-sm">
              <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                {item.image && <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-medium">{item.productName}</p>
                {item.variantLabel && <p className="text-xs text-muted-foreground">{item.variantLabel}</p>}
                <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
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
        <p className="text-sm text-muted-foreground">
          Ship to: {order.shippingName}, {order.shippingAddress}, {order.shippingCity}{" "}
          {order.shippingPostalCode}
        </p>
      </div>

      <div className="mt-8 flex justify-center gap-3">
        {order.userId && (
          <Button asChild>
            <Link href="/orders">Track my order</Link>
          </Button>
        )}
        <Button asChild variant={order.userId ? "outline" : "default"}>
          <Link href="/products">Continue shopping</Link>
        </Button>
      </div>
    </div>
  );
}
