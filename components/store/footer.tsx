import Link from "next/link";
import { Logo } from "@/components/shared/logo";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { SITE_NAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="container grid gap-10 py-12 md:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            Considered clothing, footwear and accessories — made from honest materials, built to last.
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Shop</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link href="/products" className="hover:text-foreground">All products</Link></li>
            <li><Link href="/products?sort=newest" className="hover:text-foreground">New arrivals</Link></li>
            <li><Link href="/products?sort=popular" className="hover:text-foreground">Best sellers</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Account</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link href="/login" className="hover:text-foreground">Sign in</Link></li>
            <li><Link href="/signup" className="hover:text-foreground">Create account</Link></li>
            <li><Link href="/orders" className="hover:text-foreground">Track orders</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Stay in the loop</h3>
          <p className="mb-3 text-sm text-muted-foreground">
            New arrivals and exclusive offers, once a week. No spam.
          </p>
          <NewsletterForm />
        </div>
      </div>
      <div className="border-t py-6">
        <p className="container text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
