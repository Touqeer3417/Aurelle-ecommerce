import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth-helpers";
import { isAdmin } from "@/lib/permissions";
import { AdminSidebar, AdminMobileNav } from "@/components/admin/sidebar";
import { Logo } from "@/components/shared/logo";
import { UserMenu } from "@/components/store/user-menu";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Aurelle Admin" },
  robots: { index: false, follow: false },
};

/**
 * Server-side authorization for the entire /admin tree.
 * Middleware guards the route at the edge; this layout re-verifies with a
 * full session lookup, and every admin server action checks again.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?callbackUrl=/admin");
  if (!isAdmin(user)) redirect("/");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center justify-between border-b px-4">
        <div className="flex items-center gap-3">
          <Logo className="text-base" />
          <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
            Admin
          </span>
        </div>
        <UserMenu user={user} />
      </header>
      <AdminMobileNav />
      <div className="flex flex-1">
        <AdminSidebar />
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
