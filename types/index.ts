import type { OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";

export type { OrderStatus, PaymentMethod, PaymentStatus };

/** Discriminated result type returned by all server actions. */
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export interface VariantDTO {
  id: string;
  size: string | null;
  color: string | null;
  sku: string;
  price: number | null;
  stock: number;
}

export interface ProductCardDTO {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  categoryName: string;
  categorySlug: string;
  totalStock: number;
  hasVariants: boolean;
}

export interface ProductDetailDTO extends ProductCardDTO {
  description: string;
  sku: string;
  featured: boolean;
  categoryId: string;
  images: string[];
  baseStock: number;
  variants: VariantDTO[];
  createdAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
}

export interface CartLineDTO {
  productId: string;
  variantId: string | null;
  name: string;
  slug: string;
  image: string | null;
  sku: string;
  variantLabel: string | null;
  price: number;
  compareAtPrice: number | null;
  quantity: number;
  stock: number;
}

export interface OrderItemDTO {
  id: string;
  productId: string | null;
  productName: string;
  variantLabel: string | null;
  image: string | null;
  quantity: number;
  price: number;
}

export interface StatusEventDTO {
  id: string;
  status: OrderStatus;
  createdAt: string;
}

export interface OrderSummaryDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
  customerName: string;
  customerEmail: string;
}

export interface OrderDetailDTO extends OrderSummaryDTO {
  userId: string | null;
  subtotal: number;
  shippingAmount: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  stripeSessionId: string | null;
  items: OrderItemDTO[];
  statusHistory: StatusEventDTO[];
}

export interface CatalogFilters {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  size?: string;
  color?: string;
  inStock?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "popular";
  page?: number;
}

export interface CatalogResult {
  products: ProductCardDTO[];
  total: number;
  page: number;
  totalPages: number;
}

export interface FilterFacets {
  categories: CategoryDTO[];
  sizes: string[];
  colors: string[];
  priceMin: number;
  priceMax: number;
}

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  image: string | null;
  categoryName: string;
  totalStock: number;
  variantCount: number;
  featured: boolean;
  createdAt: string;
}

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
  };
  revenueByDay: { date: string; revenue: number }[];
  ordersByDay: { date: string; orders: number }[];
  bestSellers: { name: string; quantity: number }[];
  recentOrders: OrderSummaryDTO[];
  lowStock: { id: string; name: string; sku: string; stock: number; isVariant: boolean }[];
}

export interface InventoryRow {
  id: string;
  isVariant: boolean;
  productId: string;
  productName: string;
  variantLabel: string | null;
  sku: string;
  stock: number;
}
