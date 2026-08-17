import Stripe from "stripe";

/**
 * Server-side Stripe client. The secret key never reaches the browser.
 * A placeholder is used at build time when the env var is absent so that
 * module import never crashes `next build`; real calls require a real key.
 */
export const stripe = new Stripe(
  process.env.STRIPE_SECRET_KEY || "sk_test_placeholder_not_configured",
  {
    apiVersion: "2024-06-20",
    typescript: true,
  }
);

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
