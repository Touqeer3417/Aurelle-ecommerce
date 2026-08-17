import { describe, it, expect } from "vitest";
import { computeSubtotal, computeShipping, computeTotals, discountPercent } from "@/lib/pricing";
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT_RATE } from "@/lib/constants";

describe("computeSubtotal", () => {
  it("sums unit price times quantity across lines", () => {
    expect(computeSubtotal([{ price: 25, quantity: 2 }, { price: 10, quantity: 1 }])).toBe(60);
  });

  it("returns 0 for an empty cart", () => {
    expect(computeSubtotal([])).toBe(0);
  });

  it("rounds to two decimals", () => {
    expect(computeSubtotal([{ price: 0.1, quantity: 3 }])).toBe(0.3);
  });
});

describe("computeShipping", () => {
  it("is free at and above the threshold", () => {
    expect(computeShipping(FREE_SHIPPING_THRESHOLD)).toBe(0);
    expect(computeShipping(FREE_SHIPPING_THRESHOLD + 50)).toBe(0);
  });

  it("charges the flat rate below the threshold", () => {
    expect(computeShipping(FREE_SHIPPING_THRESHOLD - 0.01)).toBe(SHIPPING_FLAT_RATE);
  });

  it("is zero for an empty order", () => {
    expect(computeShipping(0)).toBe(0);
  });
});

describe("computeTotals", () => {
  it("adds shipping to subtotal", () => {
    const totals = computeTotals([{ price: 30, quantity: 1 }]);
    expect(totals).toEqual({ subtotal: 30, shipping: SHIPPING_FLAT_RATE, total: 30 + SHIPPING_FLAT_RATE });
  });

  it("never drifts with floating point artifacts", () => {
    const totals = computeTotals([{ price: 19.99, quantity: 3 }, { price: 5.05, quantity: 2 }]);
    expect(totals.total).toBe(Math.round((totals.subtotal + totals.shipping) * 100) / 100);
  });
});

describe("discountPercent", () => {
  it("computes whole-percent discounts", () => {
    expect(discountPercent(75, 100)).toBe(25);
  });

  it("returns null when not on sale", () => {
    expect(discountPercent(100, null)).toBeNull();
    expect(discountPercent(100, 100)).toBeNull();
    expect(discountPercent(100, 90)).toBeNull();
  });
});
