"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteProduct } from "@/actions/product.actions";
import { formatPrice, formatDate } from "@/lib/utils";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { AdminProductRow } from "@/types";

export function ProductsTable({ products }: { products: AdminProductRow[] }) {
  const router = useRouter();
  const [toDelete, setToDelete] = useState<AdminProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const result = await deleteProduct(toDelete.id);
    setDeleting(false);
    setToDelete(null);
    if (result.success) {
      toast.success(`"${toDelete.name}" deleted`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[60px]">Image</TableHead>
            <TableHead>Product</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead>Category</TableHead>
            <TableHead className="text-right">Price</TableHead>
            <TableHead className="text-right">Stock</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <div className="relative h-12 w-10 overflow-hidden rounded-md bg-muted">
                  {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />}
                </div>
              </TableCell>
              <TableCell>
                <div className="font-medium">{p.name}</div>
                <div className="flex gap-1">
                  {p.featured && <Badge variant="secondary">Featured</Badge>}
                  {p.variantCount > 0 && <Badge variant="outline">{p.variantCount} variants</Badge>}
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">{p.sku}</TableCell>
              <TableCell>{p.categoryName}</TableCell>
              <TableCell className="text-right">{formatPrice(p.price)}</TableCell>
              <TableCell className="text-right">
                {p.totalStock === 0 ? (
                  <Badge variant="destructive">Out</Badge>
                ) : p.totalStock < LOW_STOCK_THRESHOLD ? (
                  <Badge variant="warning">{p.totalStock} low</Badge>
                ) : (
                  p.totalStock
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setToDelete(p)} aria-label={`Delete ${p.name}`}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete product</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete “{toDelete?.name}”? Historical orders keep their
              snapshots, but the product will no longer be purchasable. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
