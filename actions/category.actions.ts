"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth-helpers";
import { categoryInputSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import type { ActionResult, CategoryDTO } from "@/types";

export async function getCategories(): Promise<CategoryDTO[]> {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    productCount: c._count.products,
  }));
}

export async function createCategory(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const parsed = categoryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid category data" };
  }

  const slug = slugify(parsed.data.name);
  try {
    const category = await prisma.category.create({
      data: { name: parsed.data.name, slug, description: parsed.data.description || null },
    });
    revalidatePath("/admin/categories");
    return { success: true, data: { id: category.id } };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "A category with this name already exists" };
    }
    console.error("[createCategory]", error);
    return { success: false, error: "Failed to create category" };
  }
}

export async function renameCategory(id: string, raw: unknown): Promise<ActionResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const parsed = categoryInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid category data" };
  }

  try {
    await prisma.category.update({
      where: { id },
      data: { name: parsed.data.name, description: parsed.data.description || null },
    });
    revalidatePath("/admin/categories");
    return { success: true, data: null };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return { success: false, error: "A category with this name already exists" };
      if (error.code === "P2025") return { success: false, error: "Category not found" };
    }
    console.error("[renameCategory]", error);
    return { success: false, error: "Failed to rename category" };
  }
}

/**
 * Deleting a category is blocked while products still reference it —
 * the relation uses onDelete: Restrict, and this guard surfaces a clear
 * message instead of a raw database error. Reassign products first.
 */
export async function deleteCategory(id: string): Promise<ActionResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    return {
      success: false,
      error: `This category still has ${productCount} product${productCount === 1 ? "" : "s"}. Reassign them to another category first.`,
    };
  }

  try {
    await prisma.category.delete({ where: { id } });
    revalidatePath("/admin/categories");
    return { success: true, data: null };
  } catch (error) {
    console.error("[deleteCategory]", error);
    return { success: false, error: "Failed to delete category" };
  }
}
