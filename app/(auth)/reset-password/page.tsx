import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/store/auth-forms";

export const metadata: Metadata = { title: "Reset password" };

interface PageProps {
  searchParams: { token?: string; email?: string };
}

export default function ResetPasswordPage({ searchParams }: PageProps) {
  if (!searchParams.token || !searchParams.email) redirect("/forgot-password");
  return <ResetPasswordForm token={searchParams.token} email={searchParams.email} />;
}
