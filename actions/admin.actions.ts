"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import { orderStatusSchema, stockAdjustmentSchema } from "@/lib/validations";
import { LOW_STOCK_THRESHOLD, PRODUCTS_PER_PAGE } from "@/lib/constants";
import { sendEmail } from "@/lib/email";
import { orderStatusUpdateEmail } from "@/lib/email-templates";
import { toOrderSummaryDTO, toOrderDetailDTO } from "@/lib/serializers";
import { formatDate } from "@/lib/utils";
import type {
  ActionResult,
  DashboardData,
  OrderDetailDTO,
  OrderSummaryDTO,
  CustomerRow,
  InventoryRow,
  OrderStatus,
} from "@/types";

const orderInclude = {
  items: true,
  statusHistory: true,
  user: { select: { name: true, email: true } },
} as const;

// ------------------------------ Dashboard ------------------------------

export async function getDashboardData(): Promise<DashboardData | null> {
  const admin = await requireAdmin();
  if (!admin) return null;

  const since = new Date();
  since.setDate(since.getDate() - 29);
  since.setHours(0, 0, 0, 0);

  const [revenueAgg, totalOrders, totalCustomers, totalProducts, revenueRows, bestSellerRows, recentOrders, lowProducts, lowVariants] =
    await Promise.all([
      prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: { not: "CANCELLED" } },
      }),
      prisma.order.count({ where: { status: { not: "CANCELLED" } } }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count(),
      prisma.$queryRaw<{ day: Date; revenue: number; orders: number }[]>`
        SELECT DATE_TRUNC('day', "createdAt") AS day,
               COALESCE(SUM("totalAmount"), 0)::float AS revenue,
               COUNT(*)::int AS orders
        FROM "Order"
        WHERE "createdAt" >= ${since} AND "status" != 'CANCELLED'
        GROUP BY 1
        ORDER BY 1
      `,
      prisma.orderItem.groupBy({
        by: ["productName"],
        where: { order: { status: { not: "CANCELLED" } } },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      prisma.order.findMany({ include: orderInclude, orderBy: { createdAt: "desc" }, take: 8 }),
      prisma.product.findMany({
        where: { variants: { none: {} }, stock: { lt: LOW_STOCK_THRESHOLD } },
        select: { id: true, name: true, sku: true, stock: true },
        take: 10,
      }),
      prisma.productVariant.findMany({
        where: { stock: { lt: LOW_STOCK_THRESHOLD } },
        select: { id: true, sku: true, stock: true, size: true, color: true, product: { select: { name: true } } },
        take: 10,
      }),
    ]);

  // Fill missing days so charts render a continuous 30-day series
  const revenueByDay: { date: string; revenue: number }[] = [];
  const ordersByDay: { date: string; orders: number }[] = [];
  const rowByDay = new Map(revenueRows.map((r) => [new Date(r.day).toDateString(), r]));
  for (let i = 0; i < 30; i++) {
    const day = new Date(since.getTime() + i * 86400000);
    const row = rowByDay.get(day.toDateString());
    const label = formatDate(day);
    revenueByDay.push({ date: label, revenue: row ? Math.round(row.revenue * 100) / 100 : 0 });
    ordersByDay.push({ date: label, orders: row ? Number(row.orders) : 0 });
  }

  return {
    kpis: {
      totalRevenue: Math.round(Number(revenueAgg._sum.totalAmount ?? 0) * 100) / 100,
      totalOrders,
      totalCustomers,
      totalProducts,
    },
    revenueByDay,
    ordersByDay,
    bestSellers: bestSellerRows.map((r) => ({ name: r.productName, quantity: r._sum.quantity ?? 0 })),
    recentOrders: recentOrders.map(toOrderSummaryDTO),
    lowStock: [
      ...lowProducts.map((p) => ({ id: p.id, name: p.name, sku: p.sku, stock: p.stock, isVariant: false })),
      ...lowVariants.map((v) => ({
        id: v.id,
        name: `${v.product.name} (${[v.size, v.color].filter(Boolean).join(" / ")})`,
        sku: v.sku,
        stock: v.stock,
        isVariant: true,
      })),
    ]
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 10),
  };
}

// ------------------------------ Orders ------------------------------

export async function getAdminOrders(
  status: string | undefined,
  page: number
): Promise<{ orders: OrderSummaryDTO[]; total: number; totalPages: number }> {
  const admin = await requireAdmin();
  if (!admin) return { orders: [], total: 0, totalPages: 1 };

  const parsedStatus = orderStatusSchema.safeParse(status);
  const where = parsedStatus.success ? { status: parsedStatus.data } : {};

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      take: PRODUCTS_PER_PAGE,
      skip: (Math.max(1, page) - 1) * PRODUCTS_PER_PAGE,
    }),
  ]);

  return {
    orders: orders.map(toOrderSummaryDTO),
    total,
    totalPages: Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)),
  };
}

export async function getAdminOrder(id: string): Promise<OrderDetailDTO | null> {
  const admin = await requireAdmin();
  if (!admin) return null;
  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  return order ? toOrderDetailDTO(order) : null;
}

/**
 * Update an order's status. Cancellation restores stock exactly once.
 * COD orders are marked PAID when delivered. The customer is emailed
 * on every status change (failures are logged, never silently faked).
 */
export async function updateOrderStatus(id: string, rawStatus: unknown): Promise<ActionResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const parsed = orderStatusSchema.safeParse(rawStatus);
  if (!parsed.success) return { success: false, error: "Invalid status" };
  const status: OrderStatus = parsed.data;

  const order = await prisma.order.findUnique({ where: { id }, include: orderInclude });
  if (!order) return { success: false, error: "Order not found" };
  if (order.status === status) return { success: true, data: null };
  if (order.status === "CANCELLED") {
    return { success: false, error: "A cancelled order cannot be reopened" };
  }
  if (order.status === "DELIVERED") {
    return { success: false, error: "A delivered order cannot be changed" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      if (status === "CANCELLED") {
        // Restore reserved stock
        for (const item of order.items) {
          if (item.variantId) {
            await tx.productVariant.updateMany({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            });
          } else if (item.productId) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            });
          }
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status,
          // Cash on Delivery is collected when the parcel is delivered
          ...(status === "DELIVERED" && order.paymentMethod === "COD"
            ? { paymentStatus: "PAID" as const }
            : {}),
          // Refund bookkeeping when a paid Stripe order is cancelled
          ...(status === "CANCELLED" && order.paymentStatus === "PAID"
            ? { paymentStatus: "REFUNDED" as const }
            : {}),
        },
      });
      await tx.orderStatusEvent.create({ data: { orderId: order.id, status } });
    });
  } catch (error) {
    console.error("[updateOrderStatus]", error);
    return { success: false, error: "Failed to update order status" };
  }

  // Notify the customer — email failures never block the status change
  const recipient = order.user?.email ?? order.guestEmail;
  if (recipient) {
    const updated = await prisma.order.findUnique({ where: { id: order.id }, include: orderInclude });
    if (updated) {
      const result = await sendEmail({
        to: recipient,
        ...orderStatusUpdateEmail(toOrderDetailDTO(updated)),
      });
      if (!result.ok) {
        console.warn(`[updateOrderStatus] Status email not sent for ${order.orderNumber}: ${result.error}`);
      }
    }
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/orders");
  return { success: true, data: null };
}

// ------------------------------ Customers ------------------------------

export async function getCustomers(page: number): Promise<{ customers: CustomerRow[]; total: number; totalPages: number }> {
  const admin = await requireAdmin();
  if (!admin) return { customers: [], total: 0, totalPages: 1 };

  const [total, users, spentRows] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      take: PRODUCTS_PER_PAGE,
      skip: (Math.max(1, page) - 1) * PRODUCTS_PER_PAGE,
      include: { _count: { select: { orders: true } } },
    }),
    prisma.order.groupBy({
      by: ["userId"],
      where: { status: { not: "CANCELLED" }, userId: { not: null } },
      _sum: { totalAmount: true },
    }),
  ]);

  const spentByUser = new Map(spentRows.map((r) => [r.userId, Number(r._sum.totalAmount ?? 0)]));

  return {
    customers: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      image: u.image,
      orderCount: u._count.orders,
      totalSpent: Math.round((spentByUser.get(u.id) ?? 0) * 100) / 100,
      createdAt: u.createdAt.toISOString(),
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)),
  };
}

export async function getCustomerDetail(
  id: string
): Promise<{ customer: CustomerRow; orders: OrderSummaryDTO[] } | null> {
  const admin = await requireAdmin();
  if (!admin) return null;

  const user = await prisma.user.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
  if (!user) return null;

  const [orders, spent] = await Promise.all([
    prisma.order.findMany({
      where: { userId: id },
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { userId: id, status: { not: "CANCELLED" } },
    }),
  ]);

  return {
    customer: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      orderCount: user._count.orders,
      totalSpent: Math.round(Number(spent._sum.totalAmount ?? 0) * 100) / 100,
      createdAt: user.createdAt.toISOString(),
    },
    orders: orders.map(toOrderSummaryDTO),
  };
}

// ------------------------------ Inventory ------------------------------

export async function getInventory(
  lowOnly: boolean,
  page: number
): Promise<{ rows: InventoryRow[]; total: number; totalPages: number }> {
  const admin = await requireAdmin();
  if (!admin) return { rows: [], total: 0, totalPages: 1 };

  const [products, variants] = await Promise.all([
    prisma.product.findMany({
      where: { variants: { none: {} }, ...(lowOnly ? { stock: { lt: LOW_STOCK_THRESHOLD } } : {}) },
      orderBy: { stock: "asc" },
    }),
    prisma.productVariant.findMany({
      where: lowOnly ? { stock: { lt: LOW_STOCK_THRESHOLD } } : {},
      orderBy: { stock: "asc" },
      include: { product: { select: { name: true } } },
    }),
  ]);

  const all: InventoryRow[] = [
    ...products.map((p) => ({
      id: p.id,
      isVariant: false,
      productId: p.id,
      productName: p.name,
      variantLabel: null,
      sku: p.sku,
      stock: p.stock,
    })),
    ...variants.map((v) => ({
      id: v.id,
      isVariant: true,
      productId: v.productId,
      productName: v.product.name,
      variantLabel: [v.size, v.color].filter(Boolean).join(" / ") || null,
      sku: v.sku,
      stock: v.stock,
    })),
  ].sort((a, b) => a.stock - b.stock);

  const start = (Math.max(1, page) - 1) * PRODUCTS_PER_PAGE;
  return {
    rows: all.slice(start, start + PRODUCTS_PER_PAGE),
    total: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / PRODUCTS_PER_PAGE)),
  };
}

/** Direct stock correction from the inventory page. */
export async function adjustStock(raw: unknown): Promise<ActionResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const parsed = stockAdjustmentSchema.safeParse(raw);
  if (!parsed.success) return { success: false, error: "Invalid stock value" };
  const { target, id, stock } = parsed.data;

  try {
    if (target === "variant") {
      await prisma.productVariant.update({ where: { id }, data: { stock } });
    } else {
      await prisma.product.update({ where: { id }, data: { stock } });
    }
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");
    return { success: true, data: null };
  } catch (error) {
    console.error("[adjustStock]", error);
    return { success: false, error: "Failed to update stock" };
  }
}
