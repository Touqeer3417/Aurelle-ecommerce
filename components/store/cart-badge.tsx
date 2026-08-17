"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCartCount } from "@/hooks/use-cart";

export function CartBadge() {
  const count = useCartCount();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch — the persisted count is only known client-side
  useEffect(() => setMounted(true), []);

  return (
    <Link href="/cart" className="relative inline-flex p-1" aria-label="Cart">
      <ShoppingBag className="h-5 w-5" />
      {mounted && count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
