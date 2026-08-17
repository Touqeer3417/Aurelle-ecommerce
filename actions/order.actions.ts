"use server";

import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { stripe, isStripeConfigured } from "@/lib/stripe";
import { getSessionUser } from "@/lib/auth-helpers";
import { checkoutSchema } from "@/lib/validations";
import { computeTotals } from "@/lib/pricing";
import { generateOrderNumber } from "@/lib/order-utils";
import { canViewOrder } from "@/lib/permissions";
import { sendEmail } from "@/lib/email";
import { orderConfirmationEmail } from "@/lib/email-templates";
import { toOrderSummaryDTO, toOrderDetailDTO } from "@/lib/serializers";
import { STRIPE_CURRENCY } from "@/lib/constants";
import type { ActionResult, OrderDetailDTO, OrderSummaryDTO } from "@/types";

const orderInclude = {
  items: true,
  statusHistory: true,
  user: { select: { name: true, email: true } },
} as const;

class InsufficientStockError extends Error {
  constructor(productName: string) {
    super(`"${productName}" does not have enough stock available`);
    this.name = "InsufficientStockError";
  }
}

interface ResolvedLine {
  productId: string;
  variantId: string | null;
  productName: string;
  variantLabel: string | null;
  image: string | null;
  quantity: number;
  price: number; // server-side unit price — client prices are never trusted
}

/**
 * Create an order. Flow:
 *   validate input → re-fetch products → validate variants & stock
 *   → recompute all prices/totals server-side
 *   → transaction: create order + items + history, decrement stock, clear cart
 *   → COD: confirm + email. Stripe: create Checkout Session (payment confirmed
 *     later by the webhook — never by the client).
 */
export async function createOrder(
  raw: unknown
): Promise<ActionResult<{ orderNumber: string; checkoutUrl?: string }>> {
  const user = await getSessionUser();

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid checkout data" };
  }
  const { items, shipping, paymentMethod, email } = parsed.data;

  if (!user && !email) {
    return { success: false, error: "An email address is required for guest checkout" };
  }

  if (paymentMethod === "STRIPE" && !isStripeConfigured()) {
    return {
      success: false,
      error: "Online payment is temporarily unavailable. Please choose Cash on Delivery.",
    };
  }

  // ---- Resolve every line against the database ----
  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { variants: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: ResolvedLine[] = [];
  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product) {
      return { success: false, error: "A product in your cart is no longer available" };
    }

    let price = Number(product.price);
    let variantId: string | null = null;
    let variantLabel: string | null = null;
    let stock = product.stock;

    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) {
        return { success: false, error: `Selected options for "${product.name}" are no longer available` };
      }
      variantId = variant.id;
      stock = variant.stock;
      if (variant.price) price = Number(variant.price);
      variantLabel = [variant.size, variant.color].filter(Boolean).join(" / ") || null;
    } else if (product.variants.length > 0) {
      return { success: false, error: `Please select options for "${product.name}"` };
    }

    if (stock < item.quantity) {
      return {
        success: false,
        error: stock === 0 ? `"${product.name}" is out of stock` : `Only ${stock} left of "${product.name}"`,
      };
    }

    lines.push({
      productId: product.id,
      variantId,
      productName: product.name,
      variantLabel,
      image: product.images[0] ?? null,
      quantity: item.quantity,
      price,
    });
  }

  const totals = computeTotals(lines.map((l) => ({ price: l.price, quantity: l.quantity })));
  const customerEmail = user?.email ?? email ?? null;

  // ---- Atomic creation with order-number collision retry ----
  let order: { id: string; orderNumber: string } | null = null;
  for (let attempt = 0; attempt < 5 && !order; attempt++) {
    try {
      order = await prisma.$transaction(async (tx) => {
        // Conditional decrements prevent overselling under concurrency
        for (const line of lines) {
          const result = line.variantId
            ? await tx.productVariant.updateMany({
                where: { id: line.variantId, stock: { gte: line.quantity } },
                data: { stock: { decrement: line.quantity } },
              })
            : await tx.product.updateMany({
                where: { id: line.productId, stock: { gte: line.quantity } },
                data: { stock: { decrement: line.quantity } },
              });
          if (result.count === 0) throw new InsufficientStockError(line.productName);
        }

        const initialStatus = paymentMethod === "COD" ? "CONFIRMED" : "PENDING";

        const created = await tx.order.create({
          data: {
            orderNumber: generateOrderNumber(() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32),
            status: initialStatus,
            paymentMethod,
            paymentStatus: "PENDING",
            subtotal: totals.subtotal,
            shippingAmount: totals.shipping,
            totalAmount: totals.total,
            shippingName: shipping.fullName,
            shippingPhone: shipping.phone,
            shippingAddress: shipping.address,
            shippingCity: shipping.city,
            shippingPostalCode: shipping.postalCode,
            userId: user?.id ?? null,
            guestEmail: user ? null : customerEmail,
            items: {
              create: lines.map((l) => ({
                productId: l.productId,
                variantId: l.variantId,
                productName: l.productName,
                variantLabel: l.variantLabel,
                image: l.image,
                quantity: l.quantity,
                price: l.price,
              })),
            },
            statusHistory: { create: { status: initialStatus } },
          },
        });

        if (user) {
          await tx.cartItem.deleteMany({ where: { userId: user.id } });
        }
        return created;
      });
    } catch (error) {
      if (error instanceof InsufficientStockError) {
        return { success: false, error: error.message };
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        attempt < 4
      ) {
        continue; // order number collision — retry with a new one
      }
      console.error("[createOrder]", error);
      return { success: false, error: "Could not place your order. Please try again." };
    }
  }

  if (!order) {
    return { success: false, error: "Could not place your order. Please try again." };
  }

  // ---- COD: confirm immediately, email, done ----
  if (paymentMethod === "COD") {
    await sendOrderConfirmationSafely(order.id, customerEmail);
    revalidatePath("/orders");
    return { success: true, data: { orderNumber: order.orderNumber } };
  }

  // ---- Stripe: create a Checkout Session with server-side prices ----
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: customerEmail ?? undefined,
      line_items: [
        ...lines.map((l) => ({
          quantity: l.quantity,
          price_data: {
            currency: STRIPE_CURRENCY,
            unit_amount: Math.round(l.price * 100),
            product_data: {
              name: l.variantLabel ? `${l.productName} (${l.variantLabel})` : l.productName,
              images: l.image ? [l.image] : [],
            },
          },
        })),
        ...(totals.shipping > 0
          ? [
              {
                quantity: 1,
                price_data: {
                  currency: STRIPE_CURRENCY,
                  unit_amount: Math.round(totals.shipping * 100),
                  product_data: { name: "Shipping" },
                },
              },
            ]
          : []),
      ],
      metadata: { orderId: order.id, orderNumber: order.orderNumber },
      success_url: `${appUrl}/order-success?order=${order.orderNumber}`,
      cancel_url: `${appUrl}/checkout?cancelled=1`,
    });

    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: session.id },
    });

    if (!session.url) {
      throw new Error("Stripe did not return a checkout URL");
    }
    return { success: true, data: { orderNumber: order.orderNumber, checkoutUrl: session.url } };
  } catch (error) {
    console.error("[createOrder] Stripe session failed:", error);
    // Compensate: restore stock and mark the order as failed/cancelled.
    try {
      await prisma.$transaction(async (tx) => {
        for (const line of lines) {
          if (line.variantId) {
            await tx.productVariant.update({
              where: { id: line.variantId },
              data: { stock: { increment: line.quantity } },
            });
          } else {
            await tx.product.update({
              where: { id: line.productId },
              data: { stock: { increment: line.quantity } },
            });
          }
        }
        await tx.order.update({
          where: { id: order!.id },
          data: { status: "CANCELLED", paymentStatus: "FAILED" },
        });
        await tx.orderStatusEvent.create({ data: { orderId: order!.id, status: "CANCELLED" } });
      });
    } catch (compensationError) {
      console.error("[createOrder] Stock compensation failed:", compensationError);
    }
    return {
      success: false,
      error: "We couldn't start the payment. You have not been charged — please try again.",
    };
  }
}

async function sendOrderConfirmationSafely(orderId: string, email: string | null) {
  if (!email) return;
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: orderInclude });
    if (!order) return;
    const result = await sendEmail({ to: email, ...orderConfirmationEmail(toOrderDetailDTO(order)) });
    if (!result.ok) {
      console.warn(`[order] Confirmation email not sent for order ${order.orderNumber}: ${result.error}`);
    }
  } catch (error) {
    console.error("[order] Confirmation email failed:", error);
  }
}

// ------------------------------ Customer queries ------------------------------

export async function getUserOrders(): Promise<OrderSummaryDTO[]> {
  const user = await getSessionUser();
  if (!user) return [];
  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: orderInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return orders.map(toOrderSummaryDTO);
}

/**
 * Fetch an order by its public order number.
 * Admins and the owning customer may view it; guest orders (userId null)
 * are viewable by anyone holding the link containing the order number.
 */
export async function getOrderByNumber(orderNumber: string): Promise<OrderDetailDTO | null> {
  const user = await getSessionUser();
  const order = await prisma.order.findUnique({ where: { orderNumber }, include: orderInclude });
  if (!order) return null;
  if (!canViewOrder(user ? { id: user.id, role: user.role } : null, order.userId)) {
    if (order.userId !== null) return null;
  }
  return toOrderDetailDTO(order);
}

/** Customers may cancel their own order while it is still PENDING or CONFIRMED. */
export async function cancelOwnOrder(orderNumber: string): Promise<ActionResult<null>> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true },
  });
  if (!order || order.userId !== user.id) {
    return { success: false, error: "Order not found" };
  }
  if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
    return { success: false, error: "This order can no longer be cancelled" };
  }

  await prisma.$transaction(async (tx) => {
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
    await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    await tx.orderStatusEvent.create({ data: { orderId: order.id, status: "CANCELLED" } });
  });

  revalidatePath("/orders");
  return { success: true, data: null };
}
