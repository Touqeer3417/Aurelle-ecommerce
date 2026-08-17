"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validations";
import type { ActionResult } from "@/types";

export async function subscribeNewsletter(raw: unknown): Promise<ActionResult<null>> {
  const parsed = newsletterSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Enter a valid email address" };
  }

  try {
    await prisma.newsletterSubscriber.create({ data: { email: parsed.data.email } });
    return { success: true, data: null };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "You're already subscribed" };
    }
    console.error("[subscribeNewsletter]", error);
    return { success: false, error: "Subscription failed. Please try again." };
  }
}
