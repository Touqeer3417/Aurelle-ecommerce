import type { Metadata } from "next";
import { getCategories } from "@/actions/category.actions";
import { CategoryManager } from "@/components/admin/category-manager";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
      <CategoryManager categories={categories} />
    </div>
  );
}
