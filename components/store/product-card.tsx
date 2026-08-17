import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Heart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/shared/price";
import { discountPercent } from "@/lib/pricing";
import type { ProductCardDTO } from "@/types";

export function ProductCard({
  product,
}: {
  product: ProductCardDTO;
}) {
  const discount = discountPercent(
    product.price,
    product.compareAtPrice
  );

  const soldOut = product.totalStock === 0;

  return (
    <article className="group">
      <Link
        href={`/product/${product.slug}`}
        className="block"
        aria-label={`View ${product.name}`}
      >
        {/* Product Image */}
        <div className="relative aspect-[3/4] overflow-hidden bg-[#ebe7df]">
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="image-zoom object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.18em] text-muted-foreground">
              No image
            </div>
          )}

          {/* Top badges */}
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3.5">
            <div className="flex gap-1.5">
              {discount && (
                <Badge
                  variant="secondary"
                  className="rounded-none bg-white/95 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-foreground shadow-sm backdrop-blur-sm"
                >
                  −{discount}%
                </Badge>
              )}

              {soldOut && (
                <Badge
                  variant="secondary"
                  className="rounded-none bg-foreground/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-background"
                >
                  Sold out
                </Badge>
              )}
            </div>

            {/* Wishlist visual */}
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur-sm transition-all duration-300 group-hover:bg-white group-hover:scale-105"
            >
              <Heart className="h-4 w-4 stroke-[1.5] transition-transform duration-300 group-hover:scale-110" />
            </span>
          </div>

          {/* Hover CTA */}
          <div className="absolute inset-x-3.5 bottom-3.5 translate-y-4 opacity-0 transition-all duration-400 ease-out group-hover:translate-y-0 group-hover:opacity-100">
            <div className="flex items-center justify-between bg-white/95 px-4 py-3.5 text-[10px] font-semibold uppercase tracking-[0.18em] shadow-lg backdrop-blur-sm">
              <span>View product</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>
        </div>

        {/* Product information */}
        <div className="mt-4 space-y-1.5">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            {product.categoryName}
          </p>

          <h3 className="text-[15px] font-medium tracking-[-0.01em] transition-colors duration-200 group-hover:text-muted-foreground">
            {product.name}
          </h3>

          <Price
            price={product.price}
            compareAtPrice={product.compareAtPrice}
            className="text-sm"
          />
        </div>
      </Link>
    </article>
  );
}