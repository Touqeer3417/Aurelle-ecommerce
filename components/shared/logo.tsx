import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label={`${SITE_NAME} home`}
      className={cn(
        "group inline-flex items-center gap-3",
        className
      )}
    >
      <span className="relative flex h-9 w-9 items-center justify-center">
        <span className="absolute inset-0 rounded-full border border-foreground/15 transition-all duration-500 group-hover:scale-110 group-hover:border-foreground/40" />
        <span className="text-[13px] font-medium tracking-wide transition-transform duration-500 group-hover:rotate-12">
          A
        </span>
      </span>

      <span className="text-[17px] font-semibold uppercase tracking-[0.32em] transition-opacity duration-300 group-hover:opacity-80">
        {SITE_NAME}
      </span>
    </Link>
  );
}