import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth-helpers";
import { CheckoutForm } from "@/components/checkout/checkout-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await getSessionUser();

  return (
    <div className="container py-10">
      <h1 className="mb-8 text-3xl font-bold tracking-tight">Checkout</h1>
      <CheckoutForm defaultEmail={user?.email ?? ""} defaultName={user?.name ?? ""} />
    </div>
  );
}
