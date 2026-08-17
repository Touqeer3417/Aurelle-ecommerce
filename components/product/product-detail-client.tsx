"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Price } from "@/components/shared/price";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/hooks/use-cart";
import { setServerCartLine } from "@/actions/cart.actions";
import type { ProductDetailDTO, VariantDTO } from "@/types";

function findVariant(
  variants: VariantDTO[],
  size: string | null,
  color: string | null
): VariantDTO | undefined {
  return variants.find((v) => v.size === size && v.color === color);
}

export function ProductDetailClient({
  product,
  isAuthenticated,
}: {
  product: ProductDetailDTO;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const addLine = useCartStore((s) => s.addLine);

  const sizes = useMemo(
    () => [...new Set(product.variants.map((v) => v.size).filter((s): s is string => Boolean(s)))],
    [product.variants]
  );
  const colors = useMemo(
    () => [...new Set(product.variants.map((v) => v.color).filter((c): c is string => Boolean(c)))],
    [product.variants]
  );

  const [selectedSize, setSelectedSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [selectedColor, setSelectedColor] = useState<string | null>(colors.length === 1 ? colors[0] : null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [pending, setPending] = useState(false);

  const needsVariants = product.variants.length > 0;
  const variant = needsVariants ? findVariant(product.variants, selectedSize, selectedColor) : null;

  const selectionComplete = !needsVariants || (sizes.length > 0 ? selectedSize !== null : true) && (colors.length > 0 ? selectedColor !== null : true);

  const price = variant?.price ?? product.price;
  const stock = needsVariants ? (variant?.stock ?? 0) : product.baseStock;
  const inStock = stock > 0;
  const lowStock = inStock && stock < LOW_STOCK_THRESHOLD;

  const sizesInStock = (size: string) =>
    product.variants.some((v) => v.size === size && v.stock > 0 && (selectedColor === null || v.color === selectedColor));
  const colorsInStock = (color: string) =>
    product.variants.some((v) => v.color === color && v.stock > 0 && (selectedSize === null || v.size === selectedSize));

  const addDisabled = pending || !inStock || !selectionComplete || quantity > stock;

  const buildLine = () => ({
    productId: product.id,
    variantId: variant?.id ?? null,
    name: product.name,
    slug: product.slug,
    image: product.images[0] ?? null,
    sku: variant?.sku ?? product.sku,
    variantLabel: variant ? [variant.size, variant.color].filter(Boolean).join(" / ") || null : null,
    price,
    compareAtPrice: product.compareAtPrice,
    quantity,
    stock,
  });

  const handleAdd = async (goToCheckout: boolean) => {
    if (addDisabled) return;
    setPending(true);

    const line = buildLine();

    if (isAuthenticated) {
      const result = await setServerCartLine(line.productId, line.variantId, line.quantity);
      if (!result.success) {
        setPending(false);
        toast.error(result.error);
        return;
      }
    }

    addLine(line);
    setPending(false);

    if (goToCheckout) {
      router.push("/checkout");
    } else {
      toast.success(`${product.name} added to cart`);
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      {/* Gallery */}
      <div className="space-y-3">
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-muted">
          {product.images[activeImage] ? (
            <Image
              src={product.images[activeImage]}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">No image</div>
          )}
        </div>
        {product.images.length > 1 && (
          <div className="grid grid-cols-4 gap-3">
            {product.images.map((src, i) => (
              <button
                key={src}
                onClick={() => setActiveImage(i)}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-md border-2 bg-muted",
                  i === activeImage ? "border-primary" : "border-transparent"
                )}
                aria-label={`View image ${i + 1}`}
              >
                <Image src={src} alt="" fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex flex-col">
        <p className="text-sm text-muted-foreground">{product.categoryName}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{product.name}</h1>

        <div className="mt-3 flex items-center gap-3">
          <Price price={price} compareAtPrice={product.compareAtPrice} className="text-xl" />
          {needsVariants ? (
            selectionComplete ? (
              inStock ? (
                lowStock ? <Badge variant="warning">Only {stock} left</Badge> : <Badge variant="success">In stock</Badge>
              ) : (
                <Badge variant="muted">Out of stock</Badge>
              )
            ) : null
          ) : inStock ? (
            lowStock ? <Badge variant="warning">Only {stock} left</Badge> : <Badge variant="success">In stock</Badge>
          ) : (
            <Badge variant="muted">Out of stock</Badge>
          )}
        </div>

        <p className="mt-4 leading-relaxed text-muted-foreground">{product.description}</p>

        <Separator className="my-6" />

        {sizes.length > 0 && (
          <div className="mb-5">
            <p className="mb-2 text-sm font-medium">Size</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const available = sizesInStock(size);
                return (
                  <button
                    key={size}
                    onClick={() => available && setSelectedSize(size)}
                    disabled={!available}
                    className={cn(
                      "min-w-11 rounded-md border px-3 py-2 text-sm",
                      selectedSize === size
                        ? "border-primary bg-primary text-primary-foreground"
                        : available
                          ? "hover:border-foreground"
                          : "cursor-not-allowed text-muted-foreground line-through opacity-50"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {colors.length > 0 && (
          <div className="mb-5">
            <p className="mb-2 text-sm font-medium">Color</p>
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => {
                const available = colorsInStock(color);
                return (
                  <button
                    key={color}
                    onClick={() => available && setSelectedColor(color)}
                    disabled={!available}
                    className={cn(
                      "rounded-md border px-3 py-2 text-sm",
                      selectedColor === color
                        ? "border-primary bg-primary text-primary-foreground"
                        : available
                          ? "hover:border-foreground"
                          : "cursor-not-allowed text-muted-foreground line-through opacity-50"
                    )}
                  >
                    {color}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantity */}
        <div className="mb-6">
          <p className="mb-2 text-sm font-medium">Quantity</p>
          <div className="inline-flex items-center rounded-md border">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-10 text-center text-sm font-medium">{quantity}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setQuantity((q) => Math.min(q + 1, stock || 1))}
              disabled={!inStock || quantity >= stock}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            size="lg"
            variant="outline"
            className="flex-1"
            disabled={addDisabled}
            onClick={() => handleAdd(false)}
          >
            {!selectionComplete && needsVariants
              ? "Select options"
              : !inStock
                ? "Out of stock"
                : "Add to cart"}
          </Button>
          <Button size="lg" className="flex-1" disabled={addDisabled} onClick={() => handleAdd(true)}>
            Buy now
          </Button>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">SKU: {variant?.sku ?? product.sku}</p>
      </div>
    </div>
  );
}
