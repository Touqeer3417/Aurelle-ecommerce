"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { adjustStock } from "@/actions/admin.actions";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { InventoryRow } from "@/types";

function StockEditor({ row }: { row: InventoryRow }) {
  const router = useRouter();
  const [value, setValue] = useState(String(row.stock));
  const [saving, setSaving] = useState(false);

  const dirty = value !== String(row.stock);

  const save = async () => {
    if (saving || !dirty) return;
    setSaving(true);
    const result = await adjustStock({
      target: row.isVariant ? "variant" : "product",
      id: row.id,
      stock: value,
    });
    setSaving(false);
    if (result.success) {
      toast.success(`Stock updated for ${row.sku}`);
      router.refresh();
    } else {
      toast.error(result.error);
      setValue(String(row.stock));
    }
  };

  return (
    <div className="flex items-center justify-end gap-2">
      <Input
        type="number"
        min={0}
        step={1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-8 w-20 text-right"
        aria-label={`Stock for ${row.sku}`}
      />
      <Button size="sm" variant={dirty ? "default" : "outline"} onClick={save} disabled={!dirty || saving}>
        {saving ? "…" : "Save"}
      </Button>
    </div>
  );
}

export function InventoryTable({ rows }: { rows: InventoryRow[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Variant</TableHead>
          <TableHead>SKU</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Stock</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={`${row.isVariant}-${row.id}`} className={row.stock < LOW_STOCK_THRESHOLD ? "bg-amber-50/60" : undefined}>
            <TableCell className="font-medium">{row.productName}</TableCell>
            <TableCell className="text-muted-foreground">{row.variantLabel ?? "—"}</TableCell>
            <TableCell className="text-muted-foreground">{row.sku}</TableCell>
            <TableCell>
              {row.stock === 0 ? (
                <Badge variant="destructive">Out of stock</Badge>
              ) : row.stock < LOW_STOCK_THRESHOLD ? (
                <Badge variant="warning">Low stock</Badge>
              ) : (
                <Badge variant="success">In stock</Badge>
              )}
            </TableCell>
            <TableCell>
              <StockEditor row={row} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
