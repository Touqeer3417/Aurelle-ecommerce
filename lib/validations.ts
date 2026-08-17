import { z } from "zod";

// ---------- Auth ----------

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
    email: z.string().trim().toLowerCase().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be at most 72 characters")
      .regex(/[A-Za-z]/, "Password must contain a letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10, "Invalid reset link"),
    email: z.string().trim().toLowerCase().email(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72)
      .regex(/[A-Za-z]/, "Password must contain a letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ---------- Checkout ----------

export const shippingSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9][0-9 ()-]{6,19}$/, "Enter a valid phone number"),
  address: z.string().trim().min(5, "Street address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(12),
});

export const checkoutItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable(),
  quantity: z.number().int().positive().max(99),
});

export const checkoutSchema = z.object({
  items: z.array(checkoutItemSchema).min(1, "Your cart is empty").max(100),
  shipping: shippingSchema,
  paymentMethod: z.enum(["STRIPE", "COD"]),
  email: z.string().trim().toLowerCase().email().optional(), // required for guests
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

// ---------- Admin: catalog ----------

export const variantInputSchema = z.object({
  id: z.string().optional(), // present when editing existing variants
  size: z.string().trim().max(20).optional().or(z.literal("")),
  color: z.string().trim().max(30).optional().or(z.literal("")),
  sku: z.string().trim().min(2, "Variant SKU is required").max(60),
  price: z.coerce.number().positive("Price must be positive").nullable().optional(),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
});

export const productInputSchema = z
  .object({
    name: z.string().trim().min(2, "Name is required").max(120),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers and hyphens"),
    description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000),
    sku: z.string().trim().min(2, "SKU is required").max(60),
    price: z.coerce.number().positive("Price must be positive").max(1_000_000),
    compareAtPrice: z.coerce.number().positive().nullable().optional(),
    stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
    featured: z.boolean().default(false),
    categoryId: z.string().min(1, "Category is required"),
    images: z.array(z.string().url()).min(1, "Add at least one image").max(8),
    variants: z.array(variantInputSchema).max(200).default([]),
  })
  .refine((data) => data.compareAtPrice == null || data.compareAtPrice > data.price, {
    message: "Compare-at price must be higher than the price",
    path: ["compareAtPrice"],
  });

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(40),
  description: z.string().trim().max(200).optional().or(z.literal("")),
});

export const stockAdjustmentSchema = z.object({
  target: z.enum(["product", "variant"]),
  id: z.string().min(1),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative").max(1_000_000),
});

export const orderStatusSchema = z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]);

export const imageUploadConstraints = {
  maxSizeBytes: 4 * 1024 * 1024, // 4 MB
  allowedTypes: ["image/jpeg", "image/png", "image/webp"],
} as const;

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ShippingInput = z.infer<typeof shippingSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
