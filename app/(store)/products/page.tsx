import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import { getProducts, getFilterFacets } from "@/actions/product.actions";
import { ProductCard } from "@/components/store/product-card";
import { CatalogFilters } from "@/components/store/catalog-filters";
import { SortSelect } from "@/components/store/sort-select";
import { Pagination } from "@/components/store/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import type { CatalogFilters as Filters } from "@/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop all products",
  description: "Browse the full Aurelle collection — clothing, footwear and accessories.",
};

interface PageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

function str(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export default async function ProductsPage({ searchParams }: PageProps) {
  const filters: Filters = {
    q: str(searchParams.q),
    category: str(searchParams.category),
    size: str(searchParams.size),
    color: str(searchParams.color),
    inStock: str(searchParams.inStock) === "true",
    sort: (str(searchParams.sort) as Filters["sort"]) ?? "newest",
    page: Number(str(searchParams.page) ?? "1") || 1,
    minPrice: str(searchParams.minPrice) ? Number(str(searchParams.minPrice)) : undefined,
    maxPrice: str(searchParams.maxPrice) ? Number(str(searchParams.maxPrice)) : undefined,
  };

  const [result, facets] = await Promise.all([getProducts(filters), getFilterFacets()]);

  return (
    <div className="container py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          {filters.q ? `Results for “${filters.q}”` : "Shop all"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {result.total} product{result.total === 1 ? "" : "s"}
        </p>
      </div>

      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <CatalogFilters facets={facets} />

        <div>
          <div className="mb-6 flex justify-end">
            <SortSelect />
          </div>

          {result.products.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products found"
              description="Try adjusting your search or removing some filters."
              actionLabel="Browse everything"
              actionHref="/products"
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
                {result.products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination page={result.page} totalPages={result.totalPages} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
