import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/shared/price";
import { discountPercent } from "@/lib/pricing";
import type { ProductCardDTO } from "@/types";

export function ProductCard({ product }: { product: ProductCardDTO }) {
  const discount = discountPercent(product.price, product.compareAtPrice);
  const soldOut = product.totalStock === 0;

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-muted">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No image
          </div>
        )}
        <div className="absolute left-2 top-2 flex gap-1">
          {discount && <Badge variant="destructive">-{discount}%</Badge>}
          {soldOut && <Badge variant="muted">Sold out</Badge>}
        </div>
      </div>
      <div className="mt-3 space-y-1">
        <p className="text-xs text-muted-foreground">{product.categoryName}</p>
        <h3 className="text-sm font-medium leading-snug group-hover:underline">{product.name}</h3>
        <Price price={product.price} compareAtPrice={product.compareAtPrice} className="text-sm" />
      </div>
    </Link>
  );
}
