import Link from "next/link";
import { getSessionUser } from "@/lib/auth-helpers";
import { getCategories } from "@/actions/category.actions";
import { Logo } from "@/components/shared/logo";
import { SearchBar } from "@/components/store/search-bar";
import { CartBadge } from "@/components/store/cart-badge";
import { UserMenu } from "@/components/store/user-menu";
import { MobileNav } from "@/components/store/mobile-nav";

export async function Header() {
  const [user, categories] = await Promise.all([
    getSessionUser(),
    getCategories(),
  ]);

  return (
    <>
      <div className="bg-foreground px-4 py-2.5 text-center text-[9px] font-semibold uppercase tracking-[0.28em] text-background">
        Complimentary shipping on orders over $100
      </div>

      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-2xl supports-[backdrop-filter]:bg-background/70">
        <div className="luxury-container">
          <div className="flex h-[78px] items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <MobileNav categories={categories} />
              <Logo />
            </div>

            <nav
              className="hidden items-center gap-8 lg:flex"
              aria-label="Main navigation"
            >
              <Link
                href="/products"
                className="text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors duration-300 hover:text-muted-foreground"
              >
                Shop
              </Link>

              {categories.slice(0, 5).map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground transition-colors duration-300 hover:text-foreground"
                >
                  {category.name}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-1 sm:gap-3">
              <div className="hidden md:block">
                <SearchBar />
              </div>
              <UserMenu user={user} />
              <CartBadge />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}