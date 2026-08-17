"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { cartLineKey } from "@/lib/cart-utils";
import type { CartLineDTO } from "@/types";

/**
 * Client-side cart store.
 *
 * - Guests: persisted to localStorage only.
 * - Authenticated users: mirrored to PostgreSQL via server actions
 *   (see actions/cart.actions.ts). CartSync reconciles on login.
 * - Prices here are display snapshots; the server re-validates price
 *   and stock before any order is created.
 */
interface CartState {
  lines: CartLineDTO[];
  addLine: (line: CartLineDTO) => void;
  removeLine: (productId: string, variantId: string | null) => void;
  setQuantity: (productId: string, variantId: string | null, quantity: number) => void;
  setAll: (lines: CartLineDTO[]) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      lines: [],

      addLine: (line) =>
        set((state) => {
          const key = cartLineKey(line);
          const existing = state.lines.find((l) => cartLineKey(l) === key);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                cartLineKey(l) === key
                  ? { ...l, quantity: Math.min(l.quantity + line.quantity, line.stock || 99) }
                  : l
              ),
            };
          }
          return { lines: [...state.lines, line] };
        }),

      removeLine: (productId, variantId) =>
        set((state) => ({
          lines: state.lines.filter((l) => cartLineKey(l) !== cartLineKey({ productId, variantId })),
        })),

      setQuantity: (productId, variantId, quantity) =>
        set((state) => {
          const key = cartLineKey({ productId, variantId });
          if (quantity <= 0) {
            return { lines: state.lines.filter((l) => cartLineKey(l) !== key) };
          }
          return {
            lines: state.lines.map((l) =>
              cartLineKey(l) === key ? { ...l, quantity: Math.min(quantity, l.stock || 99) } : l
            ),
          };
        }),

      setAll: (lines) => set({ lines }),
      clear: () => set({ lines: [] }),
    }),
    { name: "aurelle-cart" }
  )
);

export function useCartCount(): number {
  return useCartStore((state) => state.lines.reduce((sum, l) => sum + l.quantity, 0));
}
