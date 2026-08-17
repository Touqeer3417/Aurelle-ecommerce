"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { FilterFacets } from "@/types";

/**
 * Sidebar filters. All state lives in the URL (searchParams) so filtered
 * views are shareable and filtering happens server-side.
 */
export function CatalogFilters({ facets }: { facets: FilterFacets }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");

  const current = (key: string) => searchParams.get(key);

  const setParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === null || value === "") params.delete(key);
    else params.set(key, value);
    params.delete("page"); // filters reset pagination
    router.push(`${pathname}?${params.toString()}`);
  };

  const toggleParam = (key: string, value: string) => {
    setParam(key, current(key) === value ? null : value);
  };

  const applyPrice = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (minPrice) params.set("minPrice", minPrice);
    else params.delete("minPrice");
    if (maxPrice) params.set("maxPrice", maxPrice);
    else params.delete("maxPrice");
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const clearAll = () => router.push(pathname);

  const hasFilters = ["q", "category", "minPrice", "maxPrice", "size", "color", "inStock"].some(
    (k) => searchParams.get(k)
  );

  return (
    <aside className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filters</h2>
        {hasFilters && (
          <button onClick={clearAll} className="text-xs text-muted-foreground underline hover:text-foreground">
            Clear all
          </button>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Category</h3>
        <ul className="space-y-1">
          {facets.categories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => toggleParam("category", c.slug)}
                className={cn(
                  "text-sm hover:underline",
                  current("category") === c.slug ? "font-semibold" : "text-muted-foreground"
                )}
              >
                {c.name} <span className="text-xs">({c.productCount})</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <Separator />

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Price</h3>
        <div className="flex items-center gap-2">
          <div>
            <Label htmlFor="minPrice" className="sr-only">Min price</Label>
            <Input
              id="minPrice"
              type="number"
              min={0}
              placeholder={String(Math.floor(facets.priceMin))}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="h-8 w-20"
            />
          </div>
          <span className="text-muted-foreground">–</span>
          <div>
            <Label htmlFor="maxPrice" className="sr-only">Max price</Label>
            <Input
              id="maxPrice"
              type="number"
              min={0}
              placeholder={String(Math.ceil(facets.priceMax))}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-8 w-20"
            />
          </div>
          <Button size="sm" variant="outline" onClick={applyPrice}>Go</Button>
        </div>
      </div>

      {facets.sizes.length > 0 && (
        <>
          <Separator />
          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Size</h3>
            <div className="flex flex-wrap gap-1.5">
              {facets.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => toggleParam("size", size)}
                  className={cn(
                    "min-w-9 rounded-md border px-2 py-1 text-xs",
                    current("size") === size
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:border-foreground"
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {facets.colors.length > 0 && (
        <>
          <Separator />
          <div>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Color</h3>
            <div className="flex flex-wrap gap-1.5">
              {facets.colors.map((color) => (
                <button
                  key={color}
                  onClick={() => toggleParam("color", color)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-xs",
                    current("color") === color
                      ? "border-primary bg-primary text-primary-foreground"
                      : "hover:border-foreground"
                  )}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <Separator />

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={current("inStock") === "true"}
          onChange={(e) => setParam("inStock", e.target.checked ? "true" : null)}
          className="h-4 w-4 rounded border-input"
        />
        In stock only
      </label>
    </aside>
  );
}
