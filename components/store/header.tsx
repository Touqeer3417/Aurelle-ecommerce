import Link from "next/link";
import { getSessionUser } from "@/lib/auth-helpers";
import { getCategories } from "@/actions/category.actions";
import { Logo } from "@/components/shared/logo";
import { SearchBar } from "@/components/store/search-bar";
import { CartBadge } from "@/components/store/cart-badge";
import { UserMenu } from "@/components/store/user-menu";
import { MobileNav } from "@/components/store/mobile-nav";

export async function Header() {
  const [user, categories] = await Promise.all([getSessionUser(), getCategories()]);

  return (
    <>
      <div className="bg-primary px-4 py-2 text-center text-xs font-medium tracking-wide text-primary-foreground">
        Free shipping on orders over $100 · Easy 30-day returns
      </div>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="container relative flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <MobileNav categories={categories} />
            <Logo />
          </div>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
            <Link href="/products" className="text-sm font-medium hover:text-muted-foreground">
              Shop all
            </Link>
            {categories.slice(0, 5).map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${c.slug}`}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                {c.name}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <SearchBar />
            </div>
            <UserMenu user={user} />
            <CartBadge />
          </div>
        </div>
      </header>
    </>
  );
}
