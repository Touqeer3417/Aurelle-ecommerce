import { Check, X } from "lucide-react";
import { formatDateTime, cn } from "@/lib/utils";
import type { OrderStatus, StatusEventDTO } from "@/types";

const FLOW: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

const LABELS: Record<OrderStatus, string> = {
  PENDING: "Order placed",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function OrderTimeline({
  status,
  history,
}: {
  status: OrderStatus;
  history: StatusEventDTO[];
}) {
  const timeOf = (s: OrderStatus) =>
    history.find((h) => h.status === s)?.createdAt ?? null;

  if (status === "CANCELLED") {
    const at = timeOf("CANCELLED");
    return (
      <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
          <X className="h-4 w-4 text-red-700" />
        </span>
        <div>
          <p className="text-sm font-semibold text-red-800">Order cancelled</p>
          {at && <p className="text-xs text-red-600">{formatDateTime(at)}</p>}
        </div>
      </div>
    );
  }

  const currentIndex = FLOW.indexOf(status);

  return (
    <ol className="space-y-0">
      {FLOW.map((s, i) => {
        const reached = i <= currentIndex;
        const at = timeOf(s);
        const isLast = i === FLOW.length - 1;
        return (
          <li key={s} className="relative flex gap-3 pb-6 last:pb-0">
            {!isLast && (
              <span
                className={cn(
                  "absolute left-[11px] top-6 h-full w-0.5",
                  i < currentIndex ? "bg-primary" : "bg-border"
                )}
              />
            )}
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2",
                reached ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
              )}
            >
              {reached && <Check className="h-3 w-3" />}
            </span>
            <div>
              <p className={cn("text-sm", reached ? "font-medium" : "text-muted-foreground")}>
                {LABELS[s]}
              </p>
              {at && <p className="text-xs text-muted-foreground">{formatDateTime(at)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
