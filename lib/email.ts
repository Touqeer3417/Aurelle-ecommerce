/**
 * Transactional email abstraction.
 *
 * Uses Resend when RESEND_API_KEY is configured. When it is not (local
 * development), emails are logged to the server console and reported as
 * skipped — callers must never pretend an email was sent when it was not.
 */
import { Resend } from "resend";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export interface SendEmailResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail({ to, subject, html }: SendEmailInput): Promise<SendEmailResult> {
  if (!isEmailConfigured()) {
    console.warn(`[email] RESEND_API_KEY not configured — skipping email "${subject}" to ${to}`);
    return { ok: false, skipped: true, error: "Email service not configured" };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL || "Aurelle <onboarding@resend.dev>";
    const { error } = await resend.emails.send({ from, to, subject, html });
    if (error) {
      console.error("[email] Resend rejected the message:", error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (error) {
    console.error("[email] Failed to send:", error);
    return { ok: false, error: "Failed to send email" };
  }
}
