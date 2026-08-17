import Link from "next/link";
import { Logo } from "@/components/shared/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <div className="mb-8">
        <Logo />
      </div>
      <div className="w-full max-w-md rounded-xl border bg-card p-8 shadow-sm">{children}</div>
      <p className="mt-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">← Back to the store</Link>
      </p>
    </main>
  );
}
