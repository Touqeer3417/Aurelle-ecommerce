"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ImageUpload } from "@/components/admin/image-upload";
import { createProduct, updateProduct } from "@/actions/product.actions";
import { slugify } from "@/lib/utils";
import type { CategoryDTO, ProductDetailDTO } from "@/types";

interface VariantRow {
  id?: string;
  size: string;
  color: string;
  sku: string;
  price: string;
  stock: string;
}

const emptyVariant = (): VariantRow => ({ size: "", color: "", sku: "", price: "", stock: "0" });

export function ProductForm({
  categories,
  product,
}: {
  categories: CategoryDTO[];
  product?: ProductDetailDTO;
}) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [description, setDescription] = useState(product?.description ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPrice != null ? String(product.compareAtPrice) : ""
  );
  const [stock, setStock] = useState(product ? String(product.baseStock) : "0");
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? "");
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.map((v) => ({
      id: v.id,
      size: v.size ?? "",
      color: v.color ?? "",
      sku: v.sku,
      price: v.price != null ? String(v.price) : "",
      stock: String(v.stock),
    })) ?? []
  );
  const [submitting, setSubmitting] = useState(false);

  const onNameChange = (value: string) => {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    const payload = {
      name,
      slug,
      description,
      sku,
      price,
      compareAtPrice: compareAtPrice === "" ? null : compareAtPrice,
      stock: variants.length > 0 ? 0 : stock,
      featured,
      categoryId,
      images,
      variants: variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        sku: v.sku,
        price: v.price === "" ? null : v.price,
        stock: v.stock,
      })),
    };

    const result = isEdit ? await updateProduct(product!.id, payload) : await createProduct(payload);
    setSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Product updated" : "Product created");
    router.push("/admin/products");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" value={name} onChange={(e) => onNameChange(e.target.value)} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor="slug">Slug (URL)</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            required
            className="mt-1"
          />
        </div>
        <div>
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" value={sku} onChange={(e) => setSku(e.target.value)} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor="price">Price (USD)</Label>
          <Input id="price" type="number" min="0.01" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required className="mt-1" />
        </div>
        <div>
          <Label htmlFor="compareAtPrice">Compare-at price (optional)</Label>
          <Input id="compareAtPrice" type="number" min="0" step="0.01" value={compareAtPrice} onChange={(e) => setCompareAtPrice(e.target.value)} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className="mt-1 flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="" disabled>Select a category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        {variants.length === 0 && (
          <div>
            <Label htmlFor="stock">Stock</Label>
            <Input id="stock" type="number" min="0" step="1" value={stock} onChange={(e) => setStock(e.target.value)} required className="mt-1" />
          </div>
        )}
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="h-4 w-4 rounded border-input" />
          Feature on the homepage
        </label>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} required rows={4} className="mt-1" />
      </div>

      <div>
        <Label>Images</Label>
        <div className="mt-2">
          <ImageUpload value={images} onChange={setImages} />
        </div>
      </div>

      <Separator />

      <div>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <Label>Variants</Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Add variants for size/color combinations. When variants exist, their stock replaces the base stock.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setVariants([...variants, emptyVariant()])}>
            <Plus className="h-4 w-4" /> Add variant
          </Button>
        </div>

        {variants.length > 0 && (
          <div className="space-y-2">
            <div className="hidden grid-cols-[1fr_1fr_1.2fr_0.8fr_0.6fr_2rem] gap-2 text-xs font-medium text-muted-foreground sm:grid">
              <span>Size</span><span>Color</span><span>SKU</span><span>Price override</span><span>Stock</span><span />
            </div>
            {variants.map((variant, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-md border p-2 sm:grid-cols-[1fr_1fr_1.2fr_0.8fr_0.6fr_2rem] sm:border-0 sm:p-0">
                <Input placeholder="Size" value={variant.size} onChange={(e) => setVariants(variants.map((v, j) => (j === i ? { ...v, size: e.target.value } : v)))} />
                <Input placeholder="Color" value={variant.color} onChange={(e) => setVariants(variants.map((v, j) => (j === i ? { ...v, color: e.target.value } : v)))} />
                <Input placeholder="SKU" value={variant.sku} required onChange={(e) => setVariants(variants.map((v, j) => (j === i ? { ...v, sku: e.target.value } : v)))} />
                <Input placeholder="—" type="number" min="0" step="0.01" value={variant.price} onChange={(e) => setVariants(variants.map((v, j) => (j === i ? { ...v, price: e.target.value } : v)))} />
                <Input type="number" min="0" step="1" value={variant.stock} required onChange={(e) => setVariants(variants.map((v, j) => (j === i ? { ...v, stock: e.target.value } : v)))} />
                <Button type="button" variant="ghost" size="icon" onClick={() => setVariants(variants.filter((_, j) => j !== i))} aria-label="Remove variant">
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving…" : isEdit ? "Save changes" : "Create product"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
