import type { Metadata } from "next";
import { LoginForm } from "@/components/store/auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <LoginForm />;
}
