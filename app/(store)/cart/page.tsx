import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth-helpers";
import { CartView } from "@/components/cart/cart-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your cart" };

export default async function CartPage() {
  const user = await getSessionUser();
  return (
    <div className="container py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Your cart</h1>
      <CartView isAuthenticated={Boolean(user)} />
    </div>
  );
}
