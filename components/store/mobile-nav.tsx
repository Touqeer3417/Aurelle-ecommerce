"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { CategoryDTO } from "@/types";
import { cn } from "@/lib/utils";

export function MobileNav({ categories }: { categories: CategoryDTO[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center justify-center p-1.5 transition-opacity hover:opacity-70"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setOpen(false)}
      />

      {/* Panel */}
      <nav
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[min(100%,320px)] bg-background shadow-2xl transition-transform duration-400 ease-out",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b px-5 py-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em]">
              Menu
            </span>
            <button
              onClick={() => setOpen(false)}
              className="p-1 transition-opacity hover:opacity-70"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <ul className="flex-1 overflow-y-auto px-5 py-6">
            <li>
              <Link
                href="/products"
                onClick={() => setOpen(false)}
                className="block py-3 text-sm font-medium tracking-wide transition-colors hover:text-muted-foreground"
              >
                Shop all
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/products?category=${c.slug}`}
                  onClick={() => setOpen(false)}
                  className="block py-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </div>
  );
}