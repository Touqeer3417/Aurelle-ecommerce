"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/shared/empty-state";
import { useCartStore } from "@/hooks/use-cart";
import { validateCart, setServerCartLine } from "@/actions/cart.actions";
import { computeTotals } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/constants";

export function CartView({ isAuthenticated }: { isAuthenticated: boolean }) {
  const lines = useCartStore((s) => s.lines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeLine = useCartStore((s) => s.removeLine);
  const setAll = useCartStore((s) => s.setAll);
  const [validating, setValidating] = useState(true);

  // Re-validate against the server: prices, stock and availability
  // are always confirmed server-side before checkout.
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (lines.length === 0) {
        setValidating(false);
        return;
      }
      const validated = await validateCart(
        lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity }))
      );
      if (!cancelled) {
        // Only replace when something actually changed (avoid render loops)
        const changed =
          validated.length !== lines.length ||
          validated.some((v, i) => {
            const l = lines[i];
            return !l || l.productId !== v.productId || l.variantId !== v.variantId || l.quantity !== v.quantity || l.price !== v.price || l.stock !== v.stock;
          });
        if (changed) setAll(validated);
        setValidating(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateQuantity = (productId: string, variantId: string | null, quantity: number) => {
    setQuantity(productId, variantId, quantity);
    if (isAuthenticated) void setServerCartLine(productId, variantId, quantity);
  };

  const remove = (productId: string, variantId: string | null) => {
    removeLine(productId, variantId);
    if (isAuthenticated) void setServerCartLine(productId, variantId, 0);
  };

  if (validating) {
    return (
      <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Looks like you haven't added anything yet."
        actionLabel="Start shopping"
        actionHref="/products"
      />
    );
  }

  const totals = computeTotals(lines);
  const remainingForFreeShipping = FREE_SHIPPING_THRESHOLD - totals.subtotal;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <div>
        <ul className="divide-y">
          {lines.map((line) => (
            <li key={`${line.productId}:${line.variantId ?? ""}`} className="flex gap-4 py-5">
              <Link
                href={`/product/${line.slug}`}
                className="relative h-28 w-24 shrink-0 overflow-hidden rounded-md bg-muted"
              >
                {line.image && (
                  <Image src={line.image} alt={line.name} fill sizes="96px" className="object-cover" />
                )}
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link href={`/product/${line.slug}`} className="text-sm font-medium hover:underline">
                      {line.name}
                    </Link>
                    {line.variantLabel && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{line.variantLabel}</p>
                    )}
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatPrice(line.price)} each</p>
                  </div>
                  <p className="text-sm font-semibold">{formatPrice(line.price * line.quantity)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="inline-flex items-center rounded-md border">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateQuantity(line.productId, line.variantId, line.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      −
                    </Button>
                    <span className="w-8 text-center text-sm">{line.quantity}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateQuantity(line.productId, line.variantId, line.quantity + 1)}
                      disabled={line.quantity >= line.stock}
                      aria-label="Increase quantity"
                    >
                      +
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(line.productId, line.variantId)}
                    aria-label={`Remove ${line.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </div>
                {line.quantity >= line.stock && (
                  <p className="mt-1 text-xs text-amber-600">Max available: {line.stock}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="h-fit rounded-xl border p-6">
        <h2 className="text-lg font-semibold">Order summary</h2>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatPrice(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>{totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}</span>
          </div>
          {remainingForFreeShipping > 0 && (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              Add {formatPrice(remainingForFreeShipping)} more for free shipping
            </p>
          )}
          <Separator />
          <div className="flex justify-between text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(totals.total)}</span>
          </div>
        </div>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/checkout">Proceed to checkout</Link>
        </Button>
        <Button asChild variant="ghost" className="mt-2 w-full">
          <Link href="/products">Continue shopping</Link>
        </Button>
      </div>
    </div>
  );
}
