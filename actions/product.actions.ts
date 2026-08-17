"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { PRODUCTS_PER_PAGE } from "@/lib/constants";
import { requireAdmin } from "@/lib/auth-helpers";
import { productInputSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";
import {
  toProductCardDTO,
  toProductDetailDTO,
  totalStockOf,
} from "@/lib/serializers";
import type {
  ActionResult,
  CatalogFilters,
  CatalogResult,
  FilterFacets,
  ProductCardDTO,
  ProductDetailDTO,
  AdminProductRow,
} from "@/types";

const productInclude = { category: true, variants: true } as const;

// ------------------------------ Storefront queries ------------------------------

export async function getProducts(filters: CatalogFilters): Promise<CatalogResult> {
  const page = Math.max(1, Math.floor(filters.page ?? 1));

  const and: Prisma.ProductWhereInput[] = [];

  if (filters.q) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { variants: { some: { sku: { contains: q, mode: "insensitive" } } } },
      ],
    });
  }

  if (filters.category) {
    and.push({ category: { slug: filters.category } });
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    and.push({
      price: {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      },
    });
  }

  if (filters.size) and.push({ variants: { some: { size: filters.size } } });
  if (filters.color) and.push({ variants: { some: { color: filters.color } } });

  if (filters.inStock) {
    and.push({ OR: [{ stock: { gt: 0 } }, { variants: { some: { stock: { gt: 0 } } } }] });
  }

  const where: Prisma.ProductWhereInput = and.length > 0 ? { AND: and } : {};

  const orderBy: Prisma.ProductOrderByWithRelationInput =
    filters.sort === "price-asc"
      ? { price: "asc" }
      : filters.sort === "price-desc"
        ? { price: "desc" }
        : filters.sort === "popular"
          ? { orderItems: { _count: "desc" } }
          : { createdAt: "desc" };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy,
      take: PRODUCTS_PER_PAGE,
      skip: (page - 1) * PRODUCTS_PER_PAGE,
    }),
  ]);

  return {
    products: products.map(toProductCardDTO),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)),
  };
}

export async function getProductBySlug(slug: string): Promise<ProductDetailDTO | null> {
  const product = await prisma.product.findUnique({ where: { slug }, include: productInclude });
  return product ? toProductDetailDTO(product) : null;
}

export async function getRelatedProducts(
  categorySlug: string,
  excludeSlug: string
): Promise<ProductCardDTO[]> {
  const products = await prisma.product.findMany({
    where: { category: { slug: categorySlug }, slug: { not: excludeSlug } },
    include: productInclude,
    orderBy: { orderItems: { _count: "desc" } },
    take: 4,
  });
  return products.map(toProductCardDTO);
}

export async function getFeaturedProducts(take = 8): Promise<ProductCardDTO[]> {
  const products = await prisma.product.findMany({
    where: { featured: true },
    include: productInclude,
    orderBy: { createdAt: "desc" },
    take,
  });
  return products.map(toProductCardDTO);
}

/** Best sellers by units sold; falls back to newest products when no orders exist yet. */
export async function getBestSellerProducts(take = 8): Promise<ProductCardDTO[]> {
  const grouped = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: { productId: { not: null }, order: { status: { not: "CANCELLED" } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take,
  });

  const ids = grouped.map((g) => g.productId).filter((id): id is string => Boolean(id));
  if (ids.length === 0) {
    const products = await prisma.product.findMany({
      include: productInclude,
      orderBy: { createdAt: "desc" },
      take,
    });
    return products.map(toProductCardDTO);
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    include: productInclude,
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  return ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map(toProductCardDTO);
}

export async function getFilterFacets(): Promise<FilterFacets> {
  const [categories, sizesRaw, colorsRaw, priceAgg] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { products: true } } },
    }),
    prisma.productVariant.findMany({
      where: { size: { not: null } },
      select: { size: true },
      distinct: ["size"],
    }),
    prisma.productVariant.findMany({
      where: { color: { not: null } },
      select: { color: true },
      distinct: ["color"],
    }),
    prisma.product.aggregate({ _min: { price: true }, _max: { price: true } }),
  ]);

  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      productCount: c._count.products,
    })),
    sizes: sizesRaw.map((s) => s.size!).sort(),
    colors: colorsRaw.map((c) => c.color!).sort(),
    priceMin: Number(priceAgg._min.price ?? 0),
    priceMax: Number(priceAgg._max.price ?? 0),
  };
}

// ------------------------------ Admin mutations ------------------------------

export async function getAdminProducts(
  q: string | undefined,
  page: number
): Promise<{ products: AdminProductRow[]; total: number; totalPages: number }> {
  const admin = await requireAdmin();
  if (!admin) return { products: [], total: 0, totalPages: 1 };

  const where: Prisma.ProductWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: productInclude,
      orderBy: { createdAt: "desc" },
      take: PRODUCTS_PER_PAGE,
      skip: (Math.max(1, page) - 1) * PRODUCTS_PER_PAGE,
    }),
  ]);

  return {
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      price: Number(p.price),
      image: p.images[0] ?? null,
      categoryName: p.category.name,
      totalStock: totalStockOf(p),
      variantCount: p.variants.length,
      featured: p.featured,
      createdAt: p.createdAt.toISOString(),
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)),
  };
}

export async function getAdminProduct(id: string): Promise<ProductDetailDTO | null> {
  const admin = await requireAdmin();
  if (!admin) return null;
  const product = await prisma.product.findUnique({ where: { id }, include: productInclude });
  return product ? toProductDetailDTO(product) : null;
}

export async function createProduct(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const parsed = productInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid product data" };
  }
  const data = parsed.data;

  const conflict = await prisma.product.findFirst({
    where: { OR: [{ slug: data.slug }, { sku: data.sku }] },
    select: { slug: true, sku: true },
  });
  if (conflict) {
    return {
      success: false,
      error: conflict.slug === data.slug ? "A product with this slug already exists" : "A product with this SKU already exists",
    };
  }

  try {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        sku: data.sku,
        price: data.price,
        compareAtPrice: data.compareAtPrice ?? null,
        stock: data.variants.length > 0 ? 0 : data.stock,
        featured: data.featured,
        images: data.images,
        categoryId: data.categoryId,
        variants: {
          create: data.variants.map((v) => ({
            size: v.size || null,
            color: v.color || null,
            sku: v.sku,
            price: v.price ?? null,
            stock: v.stock,
          })),
        },
      },
    });
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return { success: true, data: { id: product.id } };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "A variant SKU already exists" };
    }
    console.error("[createProduct]", error);
    return { success: false, error: "Failed to create product" };
  }
}

export async function updateProduct(id: string, raw: unknown): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  const parsed = productInputSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid product data" };
  }
  const data = parsed.data;

  const existing = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
  if (!existing) return { success: false, error: "Product not found" };

  const conflict = await prisma.product.findFirst({
    where: { id: { not: id }, OR: [{ slug: data.slug }, { sku: data.sku }] },
    select: { id: true },
  });
  if (conflict) return { success: false, error: "Slug or SKU is already used by another product" };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name: data.name,
          slug: data.slug,
          description: data.description,
          sku: data.sku,
          price: data.price,
          compareAtPrice: data.compareAtPrice ?? null,
          stock: data.variants.length > 0 ? 0 : data.stock,
          featured: data.featured,
          images: data.images,
          categoryId: data.categoryId,
        },
      });

      const keepIds = data.variants.map((v) => v.id).filter((v): v is string => Boolean(v));
      await tx.productVariant.deleteMany({
        where: { productId: id, id: { notIn: keepIds } },
      });

      for (const variant of data.variants) {
        const payload = {
          size: variant.size || null,
          color: variant.color || null,
          sku: variant.sku,
          price: variant.price ?? null,
          stock: variant.stock,
        };
        if (variant.id) {
          await tx.productVariant.update({ where: { id: variant.id }, data: payload });
        } else {
          await tx.productVariant.create({ data: { ...payload, productId: id } });
        }
      }
    });

    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${id}`);
    revalidatePath("/products");
    revalidatePath(`/product/${data.slug}`);
    return { success: true, data: { id } };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "A variant SKU already exists" };
    }
    console.error("[updateProduct]", error);
    return { success: false, error: "Failed to update product" };
  }
}

export async function deleteProduct(id: string): Promise<ActionResult<null>> {
  const admin = await requireAdmin();
  if (!admin) return { success: false, error: "Unauthorized" };

  try {
    // OrderItem.productId uses onDelete: SetNull, so historical orders keep
    // their snapshot data (name, price, image) even after deletion.
    await prisma.product.delete({ where: { id } });
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return { success: true, data: null };
  } catch (error) {
    console.error("[deleteProduct]", error);
    return { success: false, error: "Failed to delete product" };
  }
}

export async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "product";
  let candidate = base;
  let i = 2;
  while (await prisma.product.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    candidate = `${base}-${i++}`;
  }
  return candidate;
}

