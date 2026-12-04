"use client";

import React, { useMemo, useState } from "react";
import { useXico } from "@/context/XicoContext";
import { PaymentStatusBadge } from "@/components/Badges";
import {
  CashIcon,
  DownloadIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/Icons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { exportToCsv, formatDisplayDate, formatINR } from "@/lib/format";
import type { Order, OrderStatus } from "@/types/xico";

const STATUS_TABS: ("All" | OrderStatus)[] = [
  "All",
  "New",
  "Confirmed",
  "Shipped",
  "Delivered",
  "RTO",
  "Cancelled",
];

export default function OrdersPage() {
  const {
    data,
    openOrderModal,
    saveOrder,
    deleteOrder,
    markOrderPayment,
    notify,
    todayDate,
  } = useXico();

  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [paymentPromptOrder, setPaymentPromptOrder] = useState<Order | null>(
    null,
  );
  const [paymentCashMode, setPaymentCashMode] = useState("Bank Transfer");
  const [recordCashIn, setRecordCashIn] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [deleting, setDeleting] = useState(false);

  const orders = useMemo(() => data?.orders || [], [data?.orders]);
  const settings = data?.settings;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "All" && o.orderStatus !== statusFilter) return false;
      if (sourceFilter !== "All" && o.leadSource !== sourceFilter) return false;
      if (paymentFilter !== "All" && o.paymentMode !== paymentFilter) return false;
      if (overdueOnly && !o.isOverdue) return false;
      if (q) {
        const hay = [
          o.orderId,
          o.customerName,
          o.phone,
          o.email || "",
          o.city,
          o.state,
          o.awbNumber,
          o.courier,
          ...o.items.map((i) => i.productName),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, sourceFilter, paymentFilter, overdueOnly, search]);

  if (!data) return null;

  const statusCounts = STATUS_TABS.reduce<Record<string, number>>((acc, st) => {
    acc[st] =
      st === "All"
        ? orders.length
        : orders.filter((o) => o.orderStatus === st).length;
    return acc;
  }, {});

  const handleQuickStatus = async (order: Order, nextStatus: OrderStatus) => {
    try {
      setBusyId(order._id);
      await saveOrder({ orderStatus: nextStatus }, order._id);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to update status", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await deleteOrder(deleteTarget._id);
      setDeleteTarget(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to delete order", "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `xico-orders-${todayDate}.csv`,
      [
        "Order ID",
        "Order Date",
        "Day",
        "Customer Name",
        "Phone",
        "Email",
        "City",
        "State",
        "Lead Source",
        "Telecaller",
        "Products",
        "Total Units",
        "Items Value",
        "Discount",
        "Shipping Charged",
        "Order Total",
        "Payment Mode",
        "Order Status",
        "Courier",
        "AWB",
        "Ship Date",
        "Delivered/Returned Date",
        "Days Open",
        "Payment Received",
        "Product Cost",
        "Courier Cost",
        "Profit",
        "Notes",
      ],
      filtered.map((o) => [
        o.orderId,
        o.orderDate,
        o.day,
        o.customerName,
        o.phone,
        o.email || "",
        o.city,
        o.state,
        o.leadSource,
        o.telecaller,
        o.items.map((i) => `${i.productName} x${i.qty}`).join(" + "),
        o.totalUnits,
        o.itemsValue,
        o.discount,
        o.shippingCharged,
        o.orderTotal,
        o.paymentMode,
        o.orderStatus,
        o.courier,
        o.awbNumber,
        o.shipDate,
        o.deliveredOrReturnedDate,
        o.daysOpen ?? "",
        o.paymentReceived,
        o.productCost,
        o.courierCost,
        o.profit,
        o.notes,
      ]),
    );
  };

  const columns: DataTableColumn<Order>[] = [
    {
      key: "orderId",
      header: "Order #",
      sortable: true,
      sortValue: (o) => o.orderId,
      render: (o) => (
        <div className="whitespace-nowrap">
          <div className="font-mono font-bold text-[#6b1d3a]">#{o.orderId}</div>
          <div className="text-xs text-[#5d4a52]">
            {formatDisplayDate(o.orderDate)} ({o.day})
          </div>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      sortable: true,
      sortValue: (o) => o.customerName.toLowerCase(),
      render: (o) => (
        <div className="min-w-[175px]">
          <div className="font-bold text-[#1f161a]">{o.customerName}</div>
          <div className="text-xs text-[#5d4a52] font-mono">
            {o.phone || "—"}
          </div>
          {o.email && <div className="text-xs text-[#76626b]">{o.email}</div>}
          <div className="text-xs text-[#76626b]">
            {[o.city, o.state].filter(Boolean).join(", ") || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "source",
      header: "Source / Caller",
      sortable: true,
      sortValue: (o) => o.leadSource.toLowerCase(),
      render: (o) => (
        <div className="whitespace-nowrap">
          <div className="font-medium text-[#1f161a]">{o.leadSource || "—"}</div>
          <div className="text-xs text-[#76626b]">{o.telecaller || "—"}</div>
        </div>
      ),
    },
    {
      key: "items",
      header: "Items",
      render: (o) => (
        <div className="min-w-[190px]">
          <div className="space-y-0.5">
            {o.items.map((it, idx) => (
              <div key={idx}>
                <span className="font-mono font-bold text-[#6b1d3a]">
                  {it.qty}×
                </span>{" "}
                {it.productName}
              </div>
            ))}
          </div>
          <div className="text-xs text-[#76626b] mt-0.5">
            Units: <strong className="font-mono text-[#4c3740]">{o.totalUnits}</strong>
            {o.discount > 0 && ` · Disc: ${formatINR(o.discount)}`}
          </div>
        </div>
      ),
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      sortable: true,
      sortValue: (o) => o.orderTotal,
      render: (o) => (
        <div className="whitespace-nowrap">
          <div className="font-mono font-bold text-[#1f161a]">
            {formatINR(o.orderTotal)}
          </div>
          <div className="text-xs text-[#76626b] font-mono">
            Cost: {formatINR(o.productCost)}
          </div>
        </div>
      ),
    },
    {
      key: "payment",
      header: "Payment",
      render: (o) => (
        <div className="whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <span className="font-medium">{o.paymentMode || "Unset"}</span>
            <PaymentStatusBadge status={o.paymentReceived} />
          </div>
          {o.paymentReceived !== "Yes" &&
            !["Cancelled", "RTO"].includes(o.orderStatus) && (
              <button
                type="button"
                onClick={() => {
                  setPaymentPromptOrder(o);
                  setRecordCashIn(true);
                  setPaymentCashMode(
                    o.paymentMode === "Prepaid" ? "UPI" : "Bank Transfer",
                  );
                }}
                className="mt-1 text-xs font-bold text-[#6b1d3a] hover:underline"
              >
                Mark Paid
              </button>
            )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      sortValue: (o) => o.orderStatus,
      width: "145px",
      render: (o) => (
        <Select
          size="sm"
          searchable={false}
          disabled={busyId === o._id}
          value={o.orderStatus}
          onChange={(val) => handleQuickStatus(o, val as OrderStatus)}
          options={
            settings?.orderStatuses || [
              "New",
              "Confirmed",
              "Shipped",
              "Delivered",
              "RTO",
              "Cancelled",
            ]
          }
        />
      ),
    },
    {
      key: "dispatch",
      header: "Dispatch / Age",
      render: (o) => (
        <div className="whitespace-nowrap">
          <div className="font-medium">{o.courier || "No Courier"}</div>
          {o.awbNumber && (
            <div className="text-xs font-mono text-[#76626b]">{o.awbNumber}</div>
          )}
          {o.daysOpen !== null ? (
            <span
              className={`inline-block mt-0.5 px-2 py-0.5 rounded text-xs font-bold ${o.isOverdue
                ? "bg-rose-100 text-rose-800"
                : "bg-[#f5eff2] text-[#4c3740]"
                }`}
            >
              {o.daysOpen}d open {o.isOverdue ? "· Overdue" : ""}
            </span>
          ) : o.daysToDeliver !== null ? (
            <span className="inline-block mt-0.5 text-xs text-emerald-700 font-bold">
              Closed in {o.daysToDeliver}d
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "profit",
      header: "Profit",
      align: "right",
      sortable: true,
      sortValue: (o) => o.profit,
      render: (o) => (
        <span
          className={`font-mono font-bold whitespace-nowrap ${o.profit > 0
            ? "text-emerald-700"
            : o.profit < 0
              ? "text-rose-700"
              : "text-[#76626b]"
            }`}
        >
          {formatINR(o.profit)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (o) => (
        <div className="inline-flex items-center gap-1 whitespace-nowrap">
          <button
            type="button"
            onClick={() => openOrderModal(o)}
            className="p-1.5 rounded-md text-[#76626b] hover:text-[#6b1d3a] hover:bg-[#f5eff2]"
            title="Edit Order"
          >
            <EditIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(o)}
            className="p-1.5 rounded-md text-[#76626b] hover:text-rose-600 hover:bg-rose-50"
            title="Delete Order"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h1 className="text-2xl font-bold text-[#1f161a]">Order Book</h1>
          <p className="text-sm text-[#5d4a52]">
            Manage customer orders, dispatch tracking, overdue follow-ups, and profit
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#dcd3d7] bg-white hover:bg-[#f5eff2] text-xs font-bold text-[#4c3740]"
          >
            <DownloadIcon className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => openOrderModal(null)}
            className="h-9 inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-xs font-bold text-white"
          >
            <PlusIcon className="w-4 h-4" />
            New Order
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Total Orders</div>
          <div className="mt-1 text-2xl font-bold font-mono text-[#6b1d3a]">
            {data.dashboard.overall.totalOrders}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Pending Orders</div>
          <div className="mt-1 text-2xl font-bold font-mono text-amber-700">
            {data.dashboard.overall.pending}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Delivered</div>
          <div className="mt-1 text-2xl font-bold font-mono text-emerald-700">
            {data.dashboard.overall.delivered}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Order Value</div>
          <div className="mt-1 text-2xl font-bold font-mono text-[#1f161a]">
            {formatINR(data.dashboard.overall.orderValueExclCancelled)}
          </div>
        </div>
      </div>

      {/* Status Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#eff0f3] border border-[#e5e7eb]">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${active
                    ? "bg-white text-[#6b1d3a] shadow-xs"
                    : "text-[#5c4b53] hover:text-[#1f161a]"
                  }`}
              >
                {tab}{" "}
                <span
                  className={`ml-1 font-mono ${active ? "text-[#6b1d3a]" : "text-[#8a757f]"
                    }`}
                >
                  {statusCounts[tab] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <DataTable
          key={`${statusFilter}-${sourceFilter}-${paymentFilter}-${overdueOnly}-${search}`}
          data={filtered}
          columns={columns}
          rowKey={(o) => o._id}
          defaultPageSize={10}
          emptyMessage="No orders match your current filters."
          rowClassName={(o) => (o.isOverdue ? "bg-rose-50/40" : "")}
          toolbar={
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex-1 min-w-[220px]">
                <Input
                  inputSize="sm"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search order #, customer, phone, email, city, AWB..."
                  leftAddon={<SearchIcon className="w-3.5 h-3.5" />}
                />
              </div>

              <div className="w-44">
                <Select
                  size="sm"
                  value={sourceFilter}
                  onChange={setSourceFilter}
                  options={[
                    { value: "All", label: "All Lead Sources" },
                    ...(settings?.leadSources || []).map((src) => ({
                      value: src,
                      label: src,
                    })),
                  ]}
                />
              </div>

              <div className="w-40">
                <Select
                  size="sm"
                  value={paymentFilter}
                  onChange={setPaymentFilter}
                  options={[
                    { value: "All", label: "All Payment Modes" },
                    ...(settings?.paymentModes || ["COD", "Prepaid"]).map((pm) => ({
                      value: pm,
                      label: pm,
                    })),
                  ]}
                />
              </div>

              <label className="h-8 inline-flex items-center gap-2 px-3 rounded-lg border border-[#dcd3d7] bg-white text-xs font-bold text-[#4c3740] cursor-pointer">
                <input
                  type="checkbox"
                  checked={overdueOnly}
                  onChange={(e) => setOverdueOnly(e.target.checked)}
                  className="accent-[#6b1d3a]"
                />
                5+ Days Open
              </label>
            </div>
          }
          footer={
            filtered.length > 0 ? (
              <tr>
                <td className="px-4 py-3 text-[#6b1d3a]" colSpan={3}>
                  Filtered Total ({filtered.length} orders)
                </td>
                <td className="px-4 py-3 font-mono text-[#4c3740]">
                  {filtered.reduce((s, o) => s + o.totalUnits, 0)} units
                </td>
                <td className="px-4 py-3 text-right font-mono text-[#1f161a]">
                  {formatINR(
                    filtered.reduce(
                      (s, o) =>
                        o.orderStatus === "Cancelled" ? s : s + o.orderTotal,
                      0,
                    ),
                  )}
                </td>
                <td colSpan={3} />
                <td className="px-4 py-3 text-right font-mono text-[#6b1d3a]">
                  {formatINR(filtered.reduce((s, o) => s + o.profit, 0))}
                </td>
                <td />
              </tr>
            ) : undefined
          }
        />

        {/* Mark Payment Received Modal */}
        <Modal
          open={Boolean(paymentPromptOrder)}
          onClose={() => setPaymentPromptOrder(null)}
          title={
            paymentPromptOrder
              ? `Mark Payment Received · #${paymentPromptOrder.orderId}`
              : ""
          }
          subtitle={
            paymentPromptOrder
              ? `${paymentPromptOrder.customerName} · ${formatINR(paymentPromptOrder.orderTotal)}`
              : undefined
          }
          icon={<CashIcon className="w-4 h-4" />}
          size="sm"
          footer={
            paymentPromptOrder && (
              <>
                <button
                  type="button"
                  onClick={() => setPaymentPromptOrder(null)}
                  className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await markOrderPayment(paymentPromptOrder._id, {
                        recordCash: recordCashIn,
                        mode: paymentCashMode,
                        date: todayDate,
                      });
                      setPaymentPromptOrder(null);
                    } catch (err) {
                      notify(
                        err instanceof Error
                          ? err.message
                          : "Failed to update payment",
                        "error",
                      );
                    }
                  }}
                  className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                >
                  Confirm Payment
                </button>
              </>
            )
          }
        >
          {paymentPromptOrder && (
            <div className="space-y-4">
              <label className="flex items-start gap-2.5 text-sm text-[#1f161a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={recordCashIn}
                  onChange={(e) => setRecordCashIn(e.target.checked)}
                  className="mt-1 accent-[#6b1d3a]"
                />
                <span>
                  Also record{" "}
                  <strong>{formatINR(paymentPromptOrder.orderTotal)}</strong> as Cash
                  In in Payment Register (
                  {paymentPromptOrder.paymentMode === "COD"
                    ? "COD Remittance"
                    : "Sales - Website / Prepaid"}
                  )
                </span>
              </label>

              {recordCashIn && (
                <Select
                  label="Payment Mode *"
                  value={paymentCashMode}
                  onChange={setPaymentCashMode}
                  options={settings?.cashModes || []}
                />
              )}
            </div>
          )}
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete Order"
          message={
            deleteTarget
              ? `Delete Order #${deleteTarget.orderId} (${deleteTarget.customerName})? Note: Setting status to Cancelled keeps order history intact.`
              : ""
          }
          confirmLabel="Delete Order"
          loading={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div >
      );
}
