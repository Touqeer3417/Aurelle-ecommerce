/**
 * Map Prisma models (Decimal, relations) to plain, client-safe DTOs.
 * Money is converted to number (dollars) — safe at store price ranges.
 */
import type { Prisma } from "@prisma/client";
import type {
  ProductCardDTO,
  ProductDetailDTO,
  VariantDTO,
  CartLineDTO,
  OrderSummaryDTO,
  OrderDetailDTO,
  OrderItemDTO,
  StatusEventDTO,
} from "@/types";

export const toNum = (value: Prisma.Decimal | number | null | undefined): number | null =>
  value === null || value === undefined ? null : Number(value);

export const toNumStrict = (value: Prisma.Decimal | number): number => Number(value);

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: { category: true; variants: true };
}>;

export function toVariantDTO(variant: Prisma.ProductVariantGetPayload<object>): VariantDTO {
  return {
    id: variant.id,
    size: variant.size,
    color: variant.color,
    sku: variant.sku,
    price: toNum(variant.price),
    stock: variant.stock,
  };
}

export function totalStockOf(product: { stock: number; variants: { stock: number }[] }): number {
  if (product.variants.length === 0) return product.stock;
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}

export function toProductCardDTO(product: ProductWithRelations): ProductCardDTO {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: toNumStrict(product.price),
    compareAtPrice: toNum(product.compareAtPrice),
    image: product.images[0] ?? null,
    categoryName: product.category.name,
    categorySlug: product.category.slug,
    totalStock: totalStockOf(product),
    hasVariants: product.variants.length > 0,
  };
}

export function toProductDetailDTO(product: ProductWithRelations): ProductDetailDTO {
  return {
    ...toProductCardDTO(product),
    description: product.description,
    sku: product.sku,
    featured: product.featured,
    categoryId: product.categoryId,
    images: product.images,
    baseStock: product.stock,
    variants: product.variants.map(toVariantDTO),
    createdAt: product.createdAt.toISOString(),
  };
}

type CartLineFull = {
  productId: string;
  variantId: string | null;
  quantity: number;
  product: ProductWithRelations;
  variant: Prisma.ProductVariantGetPayload<object> | null;
};

export function toCartLineDTO(line: CartLineFull): CartLineDTO {
  const price = line.variant?.price ? Number(line.variant.price) : Number(line.product.price);
  const stock = line.variant ? line.variant.stock : line.product.stock;
  return {
    productId: line.productId,
    variantId: line.variantId,
    name: line.product.name,
    slug: line.product.slug,
    image: line.product.images[0] ?? null,
    sku: line.variant?.sku ?? line.product.sku,
    variantLabel: line.variant
      ? [line.variant.size, line.variant.color].filter(Boolean).join(" / ") || null
      : null,
    price,
    compareAtPrice: toNum(line.product.compareAtPrice),
    quantity: line.quantity,
    stock,
  };
}

type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true; statusHistory: true; user: { select: { name: true; email: true } } };
}>;

export function toOrderItemDTO(item: Prisma.OrderItemGetPayload<object>): OrderItemDTO {
  return {
    id: item.id,
    productId: item.productId,
    productName: item.productName,
    variantLabel: item.variantLabel,
    image: item.image,
    quantity: item.quantity,
    price: toNumStrict(item.price),
  };
}

export function toStatusEventDTO(event: Prisma.OrderStatusEventGetPayload<object>): StatusEventDTO {
  return { id: event.id, status: event.status, createdAt: event.createdAt.toISOString() };
}

export function toOrderSummaryDTO(order: OrderWithItems): OrderSummaryDTO {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    totalAmount: toNumStrict(order.totalAmount),
    itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
    createdAt: order.createdAt.toISOString(),
    customerName: order.user?.name ?? order.shippingName,
    customerEmail: order.user?.email ?? order.guestEmail ?? "",
  };
}

export function toOrderDetailDTO(order: OrderWithItems): OrderDetailDTO {
  return {
    ...toOrderSummaryDTO(order),
    userId: order.userId,
    subtotal: toNumStrict(order.subtotal),
    shippingAmount: toNumStrict(order.shippingAmount),
    shippingName: order.shippingName,
    shippingPhone: order.shippingPhone,
    shippingAddress: order.shippingAddress,
    shippingCity: order.shippingCity,
    shippingPostalCode: order.shippingPostalCode,
    stripeSessionId: order.stripeSessionId,
    items: order.items.map(toOrderItemDTO),
    statusHistory: order.statusHistory
      .map(toStatusEventDTO)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
  };
}
