import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { SITE_NAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-border/50 bg-[#f3eee5]">
      <div className="luxury-container">
        <div className="grid gap-12 py-16 md:grid-cols-12 md:gap-10 lg:py-20">
          <div className="md:col-span-4 lg:col-span-5">
            <Logo />
            <p className="mt-5 max-w-xs text-sm leading-7 text-muted-foreground">
              Considered clothing, footwear and accessories — made from honest materials, built to last.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em]">
              Shop
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link href="/products" className="transition-colors duration-300 hover:text-foreground">
                  All products
                </Link>
              </li>
              <li>
                <Link href="/products?sort=newest" className="transition-colors duration-300 hover:text-foreground">
                  New arrivals
                </Link>
              </li>
              <li>
                <Link href="/products?sort=popular" className="transition-colors duration-300 hover:text-foreground">
                  Best sellers
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em]">
              Account
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link href="/login" className="transition-colors duration-300 hover:text-foreground">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="transition-colors duration-300 hover:text-foreground">
                  Create account
                </Link>
              </li>
              <li>
                <Link href="/orders" className="transition-colors duration-300 hover:text-foreground">
                  Track orders
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 lg:col-span-3">
            <h3 className="mb-5 text-[11px] font-semibold uppercase tracking-[0.2em]">
              Stay in the loop
            </h3>
            <p className="mb-5 text-sm leading-6 text-muted-foreground">
              New arrivals and exclusive offers, once a week. No spam.
            </p>
            <NewsletterForm />
          </div>
        </div>
      </div>

      <div className="border-t border-border/40">
        <div className="luxury-container flex flex-col items-center justify-between gap-4 py-7 sm:flex-row">
          <p className="text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
          <div className="flex gap-6 text-[11px] uppercase tracking-[0.15em] text-muted-foreground">
            <Link href="#" className="transition-colors duration-300 hover:text-foreground">
              Privacy
            </Link>
            <Link href="#" className="transition-colors duration-300 hover:text-foreground">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}