"use server";

import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth-helpers";
import { mergeCartLines, clampQuantity } from "@/lib/cart-utils";
import { toCartLineDTO } from "@/lib/serializers";
import type { ActionResult, CartLineDTO } from "@/types";

const lineInclude = {
  product: { include: { category: true, variants: true } },
  variant: true,
} as const;

async function loadServerCart(userId: string): Promise<CartLineDTO[]> {
  const items = await prisma.cartItem.findMany({
    where: { userId },
    include: lineInclude,
    orderBy: { createdAt: "asc" },
  });
  return items
    .filter((i) => i.quantity > 0)
    .map((i) => toCartLineDTO({ productId: i.productId, variantId: i.variantId, quantity: i.quantity, product: i.product, variant: i.variant }));
}

/** Fetch the authenticated user's persisted cart. */
export async function getServerCart(): Promise<CartLineDTO[]> {
  const user = await getSessionUser();
  if (!user) return [];
  return loadServerCart(user.id);
}

/**
 * Validate and enrich arbitrary cart lines against the database.
 * Used for guest carts (localStorage) before display and checkout:
 * dropped products are removed, quantities clamped to stock, and
 * prices always come from the server — never from the client.
 */
export async function validateCart(
  rawLines: { productId: string; variantId: string | null; quantity: number }[]
): Promise<CartLineDTO[]> {
  const lines = rawLines.filter((l) => l.productId && Number.isInteger(l.quantity) && l.quantity > 0).slice(0, 100);
  if (lines.length === 0) return [];

  const productIds = [...new Set(lines.map((l) => l.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { category: true, variants: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const validated: CartLineDTO[] = [];
  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) continue; // product no longer exists

    let variant = null;
    if (line.variantId) {
      variant = product.variants.find((v) => v.id === line.variantId) ?? null;
      if (!variant) continue; // variant no longer exists
    } else if (product.variants.length > 0) {
      continue; // variant required but missing
    }

    const stock = variant ? variant.stock : product.stock;
    const quantity = clampQuantity(line.quantity, stock);
    if (quantity === 0) continue; // out of stock

    validated.push(
      toCartLineDTO({ productId: product.id, variantId: variant?.id ?? null, quantity, product, variant })
    );
  }
  return validated;
}

/**
 * Merge a guest cart into the authenticated user's database cart on login.
 * Quantities are summed per line and clamped to available stock.
 * Returns the authoritative merged cart.
 */
export async function mergeGuestCart(
  guestLines: { productId: string; variantId: string | null; quantity: number }[]
): Promise<ActionResult<CartLineDTO[]>> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Not authenticated" };

  try {
    const existing = await prisma.cartItem.findMany({ where: { userId: user.id } });
    const existingInputs = existing.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      quantity: i.quantity,
    }));

    // Resolve stock for clamping during merge
    const allIds = [...new Set([...existingInputs, ...guestLines].map((l) => l.productId))];
    const products = await prisma.product.findMany({
      where: { id: { in: allIds } },
      include: { variants: true },
    });
    const byId = new Map(products.map((p) => [p.id, p]));
    const stockOf = (line: { productId: string; variantId: string | null }) => {
      const product = byId.get(line.productId);
      if (!product) return 0;
      if (line.variantId) {
        return product.variants.find((v) => v.id === line.variantId)?.stock ?? 0;
      }
      return product.variants.length > 0 ? 0 : product.stock;
    };

    const merged = mergeCartLines(guestLines, existingInputs, stockOf);

    await prisma.$transaction(async (tx) => {
      await tx.cartItem.deleteMany({ where: { userId: user.id } });
      if (merged.length > 0) {
        await tx.cartItem.createMany({
          data: merged.map((l) => ({
            userId: user.id,
            productId: l.productId,
            variantId: l.variantId,
            quantity: l.quantity,
          })),
        });
      }
    });

    return { success: true, data: await loadServerCart(user.id) };
  } catch (error) {
    console.error("[mergeGuestCart]", error);
    return { success: false, error: "Failed to merge cart" };
  }
}

/**
 * Upsert a cart line for the authenticated user.
 * quantity <= 0 removes the line. Quantity is clamped to stock server-side.
 */
export async function setServerCartLine(
  productId: string,
  variantId: string | null,
  quantity: number
): Promise<ActionResult<CartLineDTO[]>> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Not authenticated" };

  try {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { variants: true },
    });
    if (!product) return { success: false, error: "Product not found" };

    let stock = product.stock;
    if (variantId) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variant) return { success: false, error: "Variant not found" };
      stock = variant.stock;
    } else if (product.variants.length > 0) {
      return { success: false, error: "Please select product options" };
    }

    const clamped = clampQuantity(quantity, stock);
    await prisma.$transaction(async (tx) => {
      // delete + re-create avoids relying on NULL semantics in the compound unique index
      await tx.cartItem.deleteMany({ where: { userId: user.id, productId, variantId } });
      if (clamped > 0) {
        await tx.cartItem.create({
          data: { userId: user.id, productId, variantId, quantity: clamped },
        });
      }
    });

    return { success: true, data: await loadServerCart(user.id) };
  } catch (error) {
    console.error("[setServerCartLine]", error);
    return { success: false, error: "Failed to update cart" };
  }
}

export async function clearServerCart(): Promise<ActionResult<null>> {
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Not authenticated" };
  await prisma.cartItem.deleteMany({ where: { userId: user.id } });
  return { success: true, data: null };
}
