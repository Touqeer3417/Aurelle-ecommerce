import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/order-status-badge";
import { Pagination } from "@/components/store/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { getAdminOrders } from "@/actions/admin.actions";
import { formatDateTime, formatPrice, cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

const TABS = ["ALL", "PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

interface PageProps {
  searchParams: { status?: string; page?: string };
}

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  const status = searchParams.status;
  const page = Number(searchParams.page ?? "1") || 1;
  const { orders, total, totalPages } = await getAdminOrders(status, page);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
        <p className="text-sm text-muted-foreground">{total} total</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = tab === "ALL" ? !status : status === tab;
          return (
            <Link
              key={tab}
              href={tab === "ALL" ? "/admin/orders" : `/admin/orders?status=${tab}`}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                active ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-foreground"
              )}
            >
              {tab}
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No orders found"
          description={status ? "No orders with this status." : "Orders will appear here as customers check out."}
        />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Items</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link href={`/admin/orders/${order.id}`} className="font-medium hover:underline">
                        {order.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[160px]">
                        <p className="truncate">{order.customerName}</p>
                        <p className="truncate text-xs text-muted-foreground">{order.customerEmail}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(order.createdAt)}</TableCell>
                    <TableCell className="text-right">{order.itemCount}</TableCell>
                    <TableCell className="text-right font-medium">{formatPrice(order.totalAmount)}</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">
                          {order.paymentMethod === "COD" ? "Cash on delivery" : "Stripe"}
                        </span>
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination page={page} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
