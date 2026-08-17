import type { Metadata } from "next";
import Link from "next/link";
import { Boxes } from "lucide-react";
import { getInventory } from "@/actions/admin.actions";
import { InventoryTable } from "@/components/admin/inventory-table";
import { Pagination } from "@/components/store/pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inventory" };

interface PageProps {
  searchParams: { low?: string; page?: string };
}

export default async function AdminInventoryPage({ searchParams }: PageProps) {
  const lowOnly = searchParams.low === "1";
  const page = Number(searchParams.page ?? "1") || 1;
  const { rows, total, totalPages } = await getInventory(lowOnly, page);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
          <p className="text-sm text-muted-foreground">{total} stock keeping units</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/inventory"
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium",
              !lowOnly ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-foreground"
            )}
          >
            All
          </Link>
          <Link
            href="/admin/inventory?low=1"
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium",
              lowOnly ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-foreground"
            )}
          >
            Low stock only
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title={lowOnly ? "No low-stock products" : "No inventory yet"}
          description={lowOnly ? "Everything is above the low-stock threshold." : "Add products to start tracking inventory."}
        />
      ) : (
        <>
          <div className="rounded-xl border bg-card">
            <InventoryTable rows={rows} />
          </div>
          <Pagination page={page} totalPages={totalPages} />
        </>
      )}
    </div>
  );
}
