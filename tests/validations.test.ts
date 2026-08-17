import { describe, it, expect } from "vitest";
import {
  signupSchema,
  shippingSchema,
  checkoutSchema,
  productInputSchema,
} from "@/lib/validations";

describe("signupSchema", () => {
  const valid = {
    name: "Jane Doe",
    email: "jane@example.com",
    password: "Passw0rd",
    confirmPassword: "Passw0rd",
  };

  it("accepts a valid signup", () => {
    expect(signupSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    const result = signupSchema.safeParse({ ...valid, confirmPassword: "Different1" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain("confirmPassword");
    }
  });

  it("rejects weak passwords", () => {
    expect(signupSchema.safeParse({ ...valid, password: "short", confirmPassword: "short" }).success).toBe(false);
    expect(
      signupSchema.safeParse({ ...valid, password: "onlyletters", confirmPassword: "onlyletters" }).success
    ).toBe(false);
  });

  it("rejects invalid emails", () => {
    expect(signupSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });
});

describe("shippingSchema", () => {
  const valid = {
    fullName: "Jane Doe",
    phone: "+1 555 010 2030",
    address: "128 Mercer Street",
    city: "New York",
    postalCode: "10012",
  };

  it("accepts a valid address", () => {
    expect(shippingSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects bad phone numbers", () => {
    expect(shippingSchema.safeParse({ ...valid, phone: "abc" }).success).toBe(false);
  });
});

describe("checkoutSchema", () => {
  const shipping = {
    fullName: "Jane Doe",
    phone: "+1 555 010 2030",
    address: "128 Mercer Street",
    city: "New York",
    postalCode: "10012",
  };

  it("requires at least one item", () => {
    const result = checkoutSchema.safeParse({ items: [], shipping, paymentMethod: "COD" });
    expect(result.success).toBe(false);
  });

  it("rejects non-integer or zero quantities", () => {
    const result = checkoutSchema.safeParse({
      items: [{ productId: "p1", variantId: null, quantity: 0 }],
      shipping,
      paymentMethod: "COD",
    });
    expect(result.success).toBe(false);
  });

  it("rejects unknown payment methods", () => {
    const result = checkoutSchema.safeParse({
      items: [{ productId: "p1", variantId: null, quantity: 1 }],
      shipping,
      paymentMethod: "CRYPTO",
    });
    expect(result.success).toBe(false);
  });
});

describe("productInputSchema", () => {
  const valid = {
    name: "Merino Crewneck",
    slug: "merino-crewneck",
    description: "A refined crewneck knitted from extra-fine merino wool.",
    sku: "AU-MERINO",
    price: 89,
    compareAtPrice: 120,
    stock: 10,
    featured: false,
    categoryId: "cat_1",
    images: ["https://example.com/a.jpg"],
    variants: [],
  };

  it("accepts a valid product", () => {
    expect(productInputSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects compare-at price below sale price", () => {
    expect(productInputSchema.safeParse({ ...valid, compareAtPrice: 50 }).success).toBe(false);
  });

  it("rejects invalid slugs", () => {
    expect(productInputSchema.safeParse({ ...valid, slug: "Merino Crewneck!" }).success).toBe(false);
  });

  it("requires at least one image", () => {
    expect(productInputSchema.safeParse({ ...valid, images: [] }).success).toBe(false);
  });

  it("rejects negative stock", () => {
    expect(productInputSchema.safeParse({ ...valid, stock: -1 }).success).toBe(false);
  });
});
