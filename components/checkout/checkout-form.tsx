"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CreditCard, Banknote, ShoppingBag, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { EmptyState } from "@/components/shared/empty-state";
import { useCartStore } from "@/hooks/use-cart";
import { createOrder } from "@/actions/order.actions";
import { shippingSchema } from "@/lib/validations";
import { computeTotals } from "@/lib/pricing";
import { formatPrice, cn } from "@/lib/utils";

type ShippingValues = z.infer<typeof shippingSchema>;

type Step = 1 | 2 | 3;
type PaymentMethod = "STRIPE" | "COD";

const STEPS = ["Shipping", "Payment", "Review"] as const;

export function CheckoutForm({
  defaultEmail,
  defaultName,
}: {
  defaultEmail: string;
  defaultName: string;
}) {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);
  const clearCart = useCartStore((s) => s.clear);

  const [step, setStep] = useState<Step>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [email, setEmail] = useState(defaultEmail);
  const [submitting, setSubmitting] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<ShippingValues>({
    resolver: zodResolver(shippingSchema),
    defaultValues: { fullName: defaultName },
  });

  const totals = useMemo(() => computeTotals(lines), [lines]);

  if (!mounted) return null;

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Add some products before checking out."
        actionLabel="Browse products"
        actionHref="/products"
      />
    );
  }

  const goToPayment = handleSubmit(() => setStep(2));

  const placeOrder = async () => {
    if (submitting) return; // prevent duplicate submissions
    setSubmitting(true);

    const shipping = getValues();
    const result = await createOrder({
      items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, quantity: l.quantity })),
      shipping,
      paymentMethod,
      email: defaultEmail ? undefined : email,
    });

    if (!result.success) {
      setSubmitting(false);
      toast.error(result.error);
      return;
    }

    clearCart();

    if (result.data.checkoutUrl) {
      window.location.href = result.data.checkoutUrl; // Stripe Checkout
      return;
    }
    router.push(`/order-success?order=${result.data.orderNumber}`);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <div>
        {/* Stepper */}
        <ol className="mb-8 flex items-center gap-2">
          {STEPS.map((label, i) => {
            const n = (i + 1) as Step;
            const active = n === step;
            const done = n < step;
            return (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold",
                    done && "border-primary bg-primary text-primary-foreground",
                    active && "border-primary text-primary",
                    !active && !done && "text-muted-foreground"
                  )}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : n}
                </span>
                <span className={cn("text-sm", active ? "font-medium" : "text-muted-foreground")}>
                  {label}
                </span>
                {i < STEPS.length - 1 && <span className="mx-1 h-px w-8 bg-border" />}
              </li>
            );
          })}
        </ol>

        {step === 1 && (
          <form onSubmit={goToPayment} className="space-y-4">
            {!defaultEmail && (
              <div>
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="mt-1"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Order updates will be sent to this address.
                </p>
              </div>
            )}
            <div>
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" className="mt-1" {...register("fullName")} />
              {errors.fullName && <p className="mt-1 text-xs text-destructive">{errors.fullName.message}</p>}
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" type="tel" placeholder="+1 555 000 0000" className="mt-1" {...register("phone")} />
              {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div>
              <Label htmlFor="address">Street address</Label>
              <Input id="address" className="mt-1" {...register("address")} />
              {errors.address && <p className="mt-1 text-xs text-destructive">{errors.address.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" className="mt-1" {...register("city")} />
                {errors.city && <p className="mt-1 text-xs text-destructive">{errors.city.message}</p>}
              </div>
              <div>
                <Label htmlFor="postalCode">Postal code</Label>
                <Input id="postalCode" className="mt-1" {...register("postalCode")} />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-destructive">{errors.postalCode.message}</p>
                )}
              </div>
            </div>
            <Button type="submit" size="lg" className="mt-2">
              Continue to payment
            </Button>
          </form>
        )}

        {step === 2 && (
          <div>
            <RadioGroup
              value={paymentMethod}
              onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
              className="space-y-3"
            >
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-4",
                  paymentMethod === "COD" && "border-primary ring-1 ring-primary"
                )}
              >
                <RadioGroupItem value="COD" className="mt-1" />
                <span>
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Banknote className="h-4 w-4" /> Cash on Delivery
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Pay in cash when your order arrives.
                  </span>
                </span>
              </label>
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-4",
                  paymentMethod === "STRIPE" && "border-primary ring-1 ring-primary"
                )}
              >
                <RadioGroupItem value="STRIPE" className="mt-1" />
                <span>
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <CreditCard className="h-4 w-4" /> Card payment
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Secure checkout with Stripe. Visa, Mastercard, Amex and more.
                  </span>
                </span>
              </label>
            </RadioGroup>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button size="lg" onClick={() => setStep(3)}>Review order</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <div className="rounded-lg border p-4 text-sm">
              <h3 className="mb-2 font-semibold">Shipping to</h3>
              <p>{getValues("fullName")}</p>
              <p className="text-muted-foreground">
                {getValues("address")}, {getValues("city")} {getValues("postalCode")}
              </p>
              <p className="text-muted-foreground">{getValues("phone")}</p>
              <p className="mt-2 text-muted-foreground">
                Payment: {paymentMethod === "COD" ? "Cash on Delivery" : "Card (Stripe)"}
              </p>
            </div>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)} disabled={submitting}>Back</Button>
              <Button size="lg" onClick={placeOrder} disabled={submitting}>
                {submitting
                  ? "Placing order…"
                  : paymentMethod === "STRIPE"
                    ? `Pay ${formatPrice(totals.total)}`
                    : "Place order"}
              </Button>
            </div>
            {paymentMethod === "STRIPE" && (
              <p className="mt-3 text-xs text-muted-foreground">
                You will be redirected to Stripe to complete the payment securely.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Order summary */}
      <div className="h-fit rounded-xl border p-6">
        <h2 className="text-lg font-semibold">Your order</h2>
        <ul className="mt-4 space-y-3">
          {lines.map((line) => (
            <li key={`${line.productId}:${line.variantId ?? ""}`} className="flex gap-3 text-sm">
              <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-md bg-muted">
                {line.image && <Image src={line.image} alt="" fill sizes="48px" className="object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-medium leading-tight">{line.name}</p>
                {line.variantLabel && <p className="text-xs text-muted-foreground">{line.variantLabel}</p>}
                <p className="text-xs text-muted-foreground">Qty {line.quantity}</p>
              </div>
              <p className="font-medium">{formatPrice(line.price * line.quantity)}</p>
            </li>
          ))}
        </ul>
        <Separator className="my-4" />
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatPrice(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shipping</span>
            <span>{totals.shipping === 0 ? "Free" : formatPrice(totals.shipping)}</span>
          </div>
          <div className="flex justify-between pt-2 text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(totals.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
