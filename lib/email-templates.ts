import { formatPrice } from "@/lib/utils";
import type { OrderDetailDTO } from "@/types";

const BRAND = "Aurelle";

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#18181b;padding:20px 32px;">
              <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:2px;">${BRAND.toUpperCase()}</span>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 16px;font-size:20px;color:#18181b;">${title}</h1>
              ${body}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;border-top:1px solid #e4e4e7;color:#71717a;font-size:12px;">
              ${BRAND} · This is a transactional email about your order.
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function itemsTable(order: OrderDetailDTO): string {
  const rows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f4f4f5;color:#3f3f46;">${item.productName}${
          item.variantLabel ? ` <span style="color:#a1a1aa">(${item.variantLabel})</span>` : ""
        }</td>
        <td align="center" style="padding:8px 0;border-bottom:1px solid #f4f4f5;color:#3f3f46;">× ${item.quantity}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #f4f4f5;color:#18181b;">${formatPrice(item.price * item.quantity)}</td>
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0;">${rows}</table>`;
}

function totalsBlock(order: OrderDetailDTO): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;">
    <tr><td style="color:#71717a;padding:2px 0;">Subtotal</td><td align="right" style="padding:2px 0;">${formatPrice(order.subtotal)}</td></tr>
    <tr><td style="color:#71717a;padding:2px 0;">Shipping</td><td align="right" style="padding:2px 0;">${order.shippingAmount === 0 ? "Free" : formatPrice(order.shippingAmount)}</td></tr>
    <tr><td style="color:#18181b;font-weight:700;padding:8px 0 0;border-top:1px solid #e4e4e7;">Total</td><td align="right" style="font-weight:700;padding:8px 0 0;border-top:1px solid #e4e4e7;">${formatPrice(order.totalAmount)}</td></tr>
  </table>`;
}

export function orderConfirmationEmail(order: OrderDetailDTO): { subject: string; html: string } {
  const body = `
    <p style="color:#3f3f46;font-size:14px;line-height:1.6;">Hi ${order.shippingName}, thank you for your order. We've received it and will notify you as it progresses.</p>
    <p style="color:#18181b;font-size:14px;"><strong>Order:</strong> ${order.orderNumber}</p>
    ${itemsTable(order)}
    ${totalsBlock(order)}
    <p style="color:#71717a;font-size:13px;margin-top:24px;">Ship to: ${order.shippingName}, ${order.shippingAddress}, ${order.shippingCity} ${order.shippingPostalCode}</p>`;
  return { subject: `Order confirmation — ${order.orderNumber}`, html: layout("Thanks for your order", body) };
}

export function orderStatusUpdateEmail(order: OrderDetailDTO): { subject: string; html: string } {
  const statusText: Record<string, string> = {
    PENDING: "is pending",
    CONFIRMED: "has been confirmed",
    SHIPPED: "has been shipped",
    DELIVERED: "has been delivered",
    CANCELLED: "has been cancelled",
  };
  const body = `
    <p style="color:#3f3f46;font-size:14px;line-height:1.6;">Hi ${order.shippingName}, your order <strong>${order.orderNumber}</strong> ${statusText[order.status] ?? `is now ${order.status.toLowerCase()}`}.</p>
    ${order.status === "SHIPPED" ? '<p style="color:#3f3f46;font-size:14px;">Your package is on its way. We\'ll let you know once it\'s delivered.</p>' : ""}
    ${order.status === "CANCELLED" ? '<p style="color:#3f3f46;font-size:14px;">Any amount captured will be refunded according to your payment method.</p>' : ""}`;
  return {
    subject: `Your order ${order.orderNumber} ${statusText[order.status] ?? "was updated"}`,
    html: layout("Order update", body),
  };
}

export function paymentConfirmationEmail(order: OrderDetailDTO): { subject: string; html: string } {
  const body = `
    <p style="color:#3f3f46;font-size:14px;line-height:1.6;">We've received your payment of <strong>${formatPrice(order.totalAmount)}</strong> for order <strong>${order.orderNumber}</strong>.</p>
    ${itemsTable(order)}
    ${totalsBlock(order)}`;
  return { subject: `Payment received — ${order.orderNumber}`, html: layout("Payment confirmed", body) };
}

export function passwordResetEmail(resetUrl: string): { subject: string; html: string } {
  const body = `
    <p style="color:#3f3f46;font-size:14px;line-height:1.6;">We received a request to reset your password. This link expires in 1 hour.</p>
    <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#18181b;color:#ffffff;padding:12px 24px;border-radius:6px;text-decoration:none;font-size:14px;">Reset your password</a></p>
    <p style="color:#71717a;font-size:13px;">If you didn't request this, you can safely ignore this email.</p>`;
  return { subject: "Reset your Aurelle password", html: layout("Password reset", body) };
}
