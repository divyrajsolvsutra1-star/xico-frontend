import type { OrderStatus } from "@/types/xico";

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  New: "bg-sky-50 text-sky-700 border-sky-200",
  Confirmed: "bg-amber-50 text-amber-800 border-amber-200",
  Shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RTO: "bg-rose-50 text-rose-700 border-rose-200",
  Cancelled: "bg-zinc-100 text-zinc-600 border-zinc-200",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${
        ORDER_STATUS_STYLES[status] || ORDER_STATUS_STYLES.New
          }`}
    >
      {status}
    </span>
  );
}

export function StockStatusBadge({
  status,
}: {
  status: "OK" | "LOW STOCK" | "OUT OF STOCK";
}) {
  if (status === "OUT OF STOCK") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
        OUT OF STOCK
      </span>
    );
  }
  if (status === "LOW STOCK") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
        LOW STOCK
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
      OK
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  if (status === "Yes") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        Paid
      </span>
    );
  }
  if (status === "No") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
        No
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
      Pending
    </span>
  );
}
