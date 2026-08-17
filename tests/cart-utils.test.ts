import { describe, it, expect } from "vitest";
import { cartLineKey, clampQuantity, mergeCartLines } from "@/lib/cart-utils";

describe("cartLineKey", () => {
  it("distinguishes variants of the same product", () => {
    expect(cartLineKey({ productId: "p1", variantId: "v1" })).not.toBe(
      cartLineKey({ productId: "p1", variantId: "v2" })
    );
  });

  it("normalizes null variant ids", () => {
    expect(cartLineKey({ productId: "p1", variantId: null })).toBe("p1::");
  });
});

describe("clampQuantity", () => {
  it("clamps to available stock", () => {
    expect(clampQuantity(10, 3)).toBe(3);
  });

  it("returns 0 when out of stock", () => {
    expect(clampQuantity(5, 0)).toBe(0);
  });

  it("rejects invalid quantities", () => {
    expect(clampQuantity(0, 5)).toBe(1);
    expect(clampQuantity(Number.NaN, 5)).toBe(0);
  });
});

describe("mergeCartLines", () => {
  const stockOf = () => 10;

  it("sums duplicate lines from guest and existing carts", () => {
    const merged = mergeCartLines(
      [{ productId: "p1", variantId: null, quantity: 2 }],
      [{ productId: "p1", variantId: null, quantity: 3 }],
      stockOf
    );
    expect(merged).toEqual([{ productId: "p1", variantId: null, quantity: 5 }]);
  });

  it("keeps distinct variants separate", () => {
    const merged = mergeCartLines(
      [{ productId: "p1", variantId: "v1", quantity: 1 }],
      [{ productId: "p1", variantId: "v2", quantity: 1 }],
      stockOf
    );
    expect(merged).toHaveLength(2);
  });

  it("clamps merged quantities to stock", () => {
    const merged = mergeCartLines(
      [{ productId: "p1", variantId: null, quantity: 8 }],
      [{ productId: "p1", variantId: null, quantity: 8 }],
      () => 10
    );
    expect(merged[0].quantity).toBe(10);
  });

  it("drops lines with no available stock or invalid quantity", () => {
    const merged = mergeCartLines(
      [
        { productId: "gone", variantId: null, quantity: 2 },
        { productId: "p1", variantId: null, quantity: -3 },
      ],
      [],
      (line) => (line.productId === "gone" ? 0 : 5)
    );
    expect(merged).toEqual([]);
  });
});
