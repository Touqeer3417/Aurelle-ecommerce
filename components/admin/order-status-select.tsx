"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateOrderStatus } from "@/actions/admin.actions";
import type { OrderStatus } from "@/types";

const STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

export function OrderStatusSelect({ orderId, current }: { orderId: string; current: OrderStatus }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const locked = current === "CANCELLED" || current === "DELIVERED";

  const onChange = async (value: string) => {
    if (pending) return;
    setPending(true);
    const result = await updateOrderStatus(orderId, value);
    setPending(false);
    if (result.success) {
      toast.success(`Order updated to ${value}`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <Select value={current} onValueChange={onChange} disabled={pending || locked}>
      <SelectTrigger className="w-[160px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
