import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAdminProducts } from "@/actions/product.actions";
import { ProductsTable } from "@/components/admin/products-table";
import { AdminSearch } from "@/components/admin/admin-search";
import { Pagination } from "@/components/store/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { Package } from "lucide-react";

export const metadata: Metadata = { title: "Products" };

interface PageProps {
  searchParams: { q?: string; page?: string };
}

export default async function AdminProductsPage({ searchParams }: PageProps) {
  const { products, total, totalPages } = await getAdminProducts(
    searchParams.q,
    Number(searchParams.page ?? "1") || 1
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">{total} total</p>
        </div>
        <div className="flex items-center gap-3">
          <AdminSearch placeholder="Search name or SKU…" />
          <Button asChild>
            <Link href="/admin/products/new">
              <Plus className="h-4 w-4" /> New product
            </Link>
          </Button>
        </div>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description={searchParams.q ? "Try a different search term." : "Create your first product to start selling."}
          actionLabel={searchParams.q ? undefined : "New product"}
          actionHref={searchParams.q ? undefined : "/admin/products/new"}
        />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <ProductsTable products={products} />
          </div>
          <Pagination page={Number(searchParams.page ?? "1") || 1} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
