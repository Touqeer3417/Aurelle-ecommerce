import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { CartSync } from "@/components/store/cart-sync";
import { getSessionUser } from "@/lib/auth-helpers";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartSync userId={user?.id ?? null} />
    </>
  );
}
