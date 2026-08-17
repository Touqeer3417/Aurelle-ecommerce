/**
 * Pure pricing logic — shared by server actions, seed script and tests.
 * All client-side totals are advisory only; the server always recalculates.
 */
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT_RATE } from "@/lib/constants";
import { round2 } from "@/lib/utils";

export interface PricedItem {
  price: number; // unit price
  quantity: number;
}

export interface OrderTotals {
  subtotal: number;
  shipping: number;
  total: number;
}

export function computeSubtotal(items: PricedItem[]): number {
  return round2(items.reduce((sum, item) => sum + item.price * item.quantity, 0));
}

export function computeShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
}

export function computeTotals(items: PricedItem[]): OrderTotals {
  const subtotal = computeSubtotal(items);
  const shipping = computeShipping(subtotal);
  return { subtotal, shipping, total: round2(subtotal + shipping) };
}

/** Percentage discount between compare-at price and price, or null when not on sale. */
export function discountPercent(price: number, compareAtPrice: number | null): number | null {
  if (compareAtPrice === null || compareAtPrice <= price || price <= 0) return null;
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100);
}
