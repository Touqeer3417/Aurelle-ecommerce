import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn("text-xl font-bold uppercase tracking-[0.2em] text-foreground", className)}
    >
      {SITE_NAME}
    </Link>
  );
}
