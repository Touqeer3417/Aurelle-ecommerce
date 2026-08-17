/**
 * Pure cart helpers — used by the client cart store, cart merge on login, and tests.
 */

export interface CartLineInput {
  productId: string;
  variantId: string | null;
  quantity: number;
}

export function cartLineKey(line: Pick<CartLineInput, "productId" | "variantId">): string {
  return `${line.productId}::${line.variantId ?? ""}`;
}

/** Clamp a requested quantity to [1, maxStock]. Returns 0 when nothing is available. */
export function clampQuantity(quantity: number, maxStock: number): number {
  if (!Number.isFinite(quantity) || maxStock <= 0) return 0;
  return Math.min(Math.max(1, Math.floor(quantity)), maxStock);
}

/**
 * Merge a guest (localStorage) cart into a persisted cart.
 * - Same product+variant lines are combined by summing quantities.
 * - Invalid (non-positive / non-integer) quantities are dropped.
 * - `stockOf` should return the available stock for a line; merged quantity is clamped to it.
 */
export function mergeCartLines(
  guest: CartLineInput[],
  existing: CartLineInput[],
  stockOf: (line: CartLineInput) => number
): CartLineInput[] {
  const merged = new Map<string, CartLineInput>();

  const push = (line: CartLineInput) => {
    const qty = Math.floor(line.quantity);
    if (!line.productId || !Number.isFinite(qty) || qty <= 0) return;
    const key = cartLineKey(line);
    const current = merged.get(key);
    const combined = (current?.quantity ?? 0) + qty;
    const clamped = clampQuantity(combined, stockOf(line));
    if (clamped > 0) {
      merged.set(key, { productId: line.productId, variantId: line.variantId ?? null, quantity: clamped });
    }
  };

  existing.forEach(push);
  guest.forEach(push);
  return Array.from(merged.values());
}
