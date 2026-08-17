import { describe, it, expect } from "vitest";
import { generateOrderNumber, isValidOrderNumber } from "@/lib/order-utils";

describe("generateOrderNumber", () => {
  it("produces the ORD-XXXXX format", () => {
    expect(isValidOrderNumber(generateOrderNumber())).toBe(true);
  });

  it("stays within the 5-digit range for extreme RNG values", () => {
    expect(generateOrderNumber(() => 0)).toBe("ORD-10000");
    expect(generateOrderNumber(() => 0.9999999)).toBe("ORD-99999");
  });

  it("is not derived from sequential database ids", () => {
    const a = generateOrderNumber(() => 0.5);
    const b = generateOrderNumber(() => 0.5);
    expect(a).toBe(b); // deterministic given same RNG — pure function
    expect(a).not.toMatch(/ORD-0{4}1/);
  });
});

describe("isValidOrderNumber", () => {
  it("rejects malformed values", () => {
    expect(isValidOrderNumber("ORD-123")).toBe(false);
    expect(isValidOrderNumber("ord-12345")).toBe(false);
    expect(isValidOrderNumber("12345")).toBe(false);
  });
});
