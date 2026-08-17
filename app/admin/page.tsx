import type { Metadata } from "next";
import Link from "next/link";
import { DollarSign, ShoppingCart, Users, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { RevenueChart, OrdersChart, BestSellersChart } from "@/components/admin/charts";
import { getDashboardData } from "@/actions/admin.actions";
import { formatDate, formatPrice } from "@/lib/utils";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboardPage() {
  const data = await getDashboardData();
  if (!data) return null; // layout guarantees admin; this is only for type safety

  const kpis = [
    { label: "Total revenue", value: formatPrice(data.kpis.totalRevenue), icon: DollarSign },
    { label: "Total orders", value: String(data.kpis.totalOrders), icon: ShoppingCart },
    { label: "Customers", value: String(data.kpis.totalCustomers), icon: Users },
    { label: "Products", value: String(data.kpis.totalProducts), icon: Package },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.label}</CardTitle>
              <kpi.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Revenue — last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <RevenueChart data={data.revenueByDay} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Orders — last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <OrdersChart data={data.ordersByDay} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent orders</CardTitle>
            <Link href="/admin/orders" className="text-sm text-muted-foreground hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Link href={`/admin/orders/${order.id}`} className="font-medium hover:underline">
                          {order.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-[140px] truncate">{order.customerName}</TableCell>
                      <TableCell>{formatPrice(order.totalAmount)}</TableCell>
                      <TableCell>
                        <OrderStatusBadge status={order.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Best sellers</CardTitle>
            </CardHeader>
            <CardContent>
              {data.bestSellers.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sales data yet.</p>
              ) : (
                <BestSellersChart data={data.bestSellers} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Low stock
                <Badge variant="warning">&lt; {LOW_STOCK_THRESHOLD}</Badge>
              </CardTitle>
              <Link href="/admin/inventory" className="text-sm text-muted-foreground hover:underline">
                Manage
              </Link>
            </CardHeader>
            <CardContent>
              {data.lowStock.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing is running low right now.</p>
              ) : (
                <ul className="space-y-2">
                  {data.lowStock.map((item) => (
                    <li key={`${item.isVariant}-${item.id}`} className="flex items-center justify-between text-sm">
                      <span className="truncate pr-4">{item.name}</span>
                      <Badge variant={item.stock === 0 ? "destructive" : "warning"}>
                        {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
