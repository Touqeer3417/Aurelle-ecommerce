"use client";

import { useEffect, useRef } from "react";
import { useCartStore } from "@/hooks/use-cart";
import { mergeGuestCart, getServerCart } from "@/actions/cart.actions";

/**
 * Reconciles the client cart store with the server cart.
 * On login, the guest (localStorage) cart is merged into the user's
 * persisted cart; the merged, server-validated result replaces local state.
 */
export function CartSync({ userId }: { userId: string | null }) {
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    if (syncedFor.current === userId) return;
    syncedFor.current = userId;

    const localLines = useCartStore
      .getState()
      .lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity }));

    const sync = async () => {
      if (localLines.length > 0) {
        const result = await mergeGuestCart(localLines);
        if (result.success) {
          useCartStore.getState().setAll(result.data);
          return;
        }
      }
      const serverLines = await getServerCart();
      useCartStore.getState().setAll(serverLines);
    };

    void sync();
  }, [userId]);

  return null;
}
