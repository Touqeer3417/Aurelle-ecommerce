import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { orderConfirmationEmail, paymentConfirmationEmail } from "@/lib/email-templates";
import { toOrderDetailDTO } from "@/lib/serializers";

export const runtime = "nodejs";

const orderInclude = {
  items: true,
  statusHistory: true,
  user: { select: { name: true, email: true } },
} as const;

/**
 * Stripe webhook — the authoritative payment confirmation mechanism.
 * Orders are NEVER marked paid based on client-side redirects; only a
 * signature-verified `checkout.session.completed` event confirms payment.
 */
export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[stripe webhook] STRIPE_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const body = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("[stripe webhook] Signature verification failed:", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handlePaymentSucceeded(session);
        break;
      }
      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handlePaymentFailed(session, "Checkout session expired");
        break;
      }
      default:
        // Unhandled event types are acknowledged and ignored.
        break;
    }
  } catch (error) {
    console.error(`[stripe webhook] Failed to process ${event.type}:`, error);
    // Return 500 so Stripe retries the delivery.
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

async function handlePaymentSucceeded(session: Stripe.Checkout.Session) {
  if (!session.id) return;

  const order = await prisma.order.findUnique({
    where: { stripeSessionId: session.id },
    include: orderInclude,
  });
  if (!order) {
    console.error(`[stripe webhook] No order found for session ${session.id}`);
    return;
  }

  // Idempotency: only the first successful event transitions the order.
  if (order.paymentStatus !== "PENDING") return;

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: "PAID",
        status: order.status === "PENDING" ? "CONFIRMED" : order.status,
      },
      include: orderInclude,
    });
    if (order.status === "PENDING") {
      await tx.orderStatusEvent.create({ data: { orderId: order.id, status: "CONFIRMED" } });
    }
    return next;
  });

  const dto = toOrderDetailDTO(updated);
  const to = updated.user?.email ?? updated.guestEmail;
  if (to) {
    const confirmation = await sendEmail({ to, ...paymentConfirmationEmail(dto) });
    if (!confirmation.ok) console.warn(`[stripe webhook] Payment email not sent for ${order.orderNumber}: ${confirmation.error}`);
    const orderMail = await sendEmail({ to, ...orderConfirmationEmail(dto) });
    if (!orderMail.ok) console.warn(`[stripe webhook] Order email not sent for ${order.orderNumber}: ${orderMail.error}`);
  }
}

async function handlePaymentFailed(session: Stripe.Checkout.Session, reason: string) {
  if (!session.id) return;
  const order = await prisma.order.findUnique({ where: { stripeSessionId: session.id } });
  if (!order || order.paymentStatus !== "PENDING") return;

  console.warn(`[stripe webhook] Payment for ${order.orderNumber} failed: ${reason}`);
  await prisma.order.update({
    where: { id: order.id },
    data: { paymentStatus: "FAILED" },
  });
}
