import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAdminProduct } from "@/actions/product.actions";
import { getCategories } from "@/actions/category.actions";
import { ProductForm } from "@/components/admin/product-form";

export const metadata: Metadata = { title: "Edit product" };

interface PageProps {
  params: { id: string };
}

export default async function EditProductPage({ params }: PageProps) {
  const [product, categories] = await Promise.all([getAdminProduct(params.id), getCategories()]);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Edit: {product.name}</h1>
      <ProductForm categories={categories} product={product} />
    </div>
  );
}
