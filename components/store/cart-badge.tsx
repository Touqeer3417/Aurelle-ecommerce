"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCartCount } from "@/hooks/use-cart";
import { cn } from "@/lib/utils";

export function CartBadge() {
  const count = useCartCount();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center justify-center p-1.5 transition-opacity duration-300 hover:opacity-70"
      aria-label="Cart"
    >
      <ShoppingBag className="h-5 w-5" />
      {mounted && count > 0 && (
        <span
          className={cn(
            "absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background",
            "animate-in fade-in zoom-in-50 duration-300"
          )}
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}