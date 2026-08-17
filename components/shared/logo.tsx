import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${SITE_NAME} home`}
      className={cn(
        "group inline-flex items-center gap-2.5",
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-foreground/20 text-[11px] font-medium transition-all duration-300 group-hover:rotate-12 group-hover:border-foreground">
        A
      </span>

      <span className="text-[18px] font-semibold uppercase tracking-[0.28em]">
        {SITE_NAME}
      </span>
    </Link>
  );
}