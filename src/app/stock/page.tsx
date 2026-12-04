"use client";

import React, { useMemo, useState } from "react";
import { useXico } from "@/context/XicoContext";
import { StockStatusBadge } from "@/components/Badges";
import {
  DownloadIcon,
  EditIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/Icons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import {
  exportToCsv,
  formatDisplayDate,
  formatINR,
  formatPercent,
} from "@/lib/format";
import type { Order, Product, StockMovement } from "@/types/xico";

interface StockLedgerRow {
  id: string;
  date: string;
  source: "manual" | "order" | "opening";
  type: "IN" | "OUT";
  reason: string;
  productId?: string;
  productCode: string;
  productName: string;
  qty: number;
  balanceAfter: number;
  batchNo: string;
  mfgDate: string;
  expiryDate: string;
  expiryAlert: "none" | "expiring_soon" | "expired";
  costPerUnit: number;
  totalCost: number;
  supplierOrParty: string;
  notes: string;
  movement?: StockMovement;
  order?: Order;
}

export default function StockPage() {
  const {
    data,
    openProductModal,
    openStockModal,
    openOrderModal,
    deleteProduct,
    deleteStockMovement,
    notify,
    todayDate,
  } = useXico();

  const [activeTab, setActiveTab] = useState<"products" | "movements">("products");
  const [productSearch, setProductSearch] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [movementTypeFilter, setMovementTypeFilter] = useState<"All" | "IN" | "OUT">(
    "All",
  );
  const [movementSourceFilter, setMovementSourceFilter] = useState<
    "All" | "manual" | "order" | "opening"
  >("All");
  const [movementProductFilter, setMovementProductFilter] = useState("All");
  const [deleteProdTarget, setDeleteProdTarget] = useState<Product | null>(null);
  const [deleteMovTarget, setDeleteMovTarget] = useState<StockMovement | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const products = useMemo(() => data?.products || [], [data?.products]);
  const orders = useMemo(() => data?.orders || [], [data?.orders]);
  const movements = useMemo(
    () => data?.stockMovements || [],
    [data?.stockMovements],
  );
  const openingDate = data?.settings?.reportStartDate || todayDate || "2026-11-01";

  const ledgerEntries = useMemo<StockLedgerRow[]>(() => {
    const raw: Omit<StockLedgerRow, "balanceAfter">[] = [];
    const productByKey = new Map<string, Product>();
    for (const p of products) {
      productByKey.set(p._id, p);
      productByKey.set(p.code.toUpperCase(), p);
      productByKey.set(p.name.trim().toLowerCase(), p);
      if (p.openingStock > 0) {
        raw.push({
          id: `opening-${p._id}`,
          date: openingDate,
          source: "opening",
          type: "IN",
          reason: "Opening Stock",
          productId: p._id,
          productCode: p.code,
          productName: p.name,
          qty: p.openingStock,
          batchNo: "",
          mfgDate: "",
          expiryDate: "",
          expiryAlert: "none",
          costPerUnit: p.costPerUnit,
          totalCost: Math.round(p.openingStock * p.costPerUnit * 100) / 100,
          supplierOrParty: "Initial Godown Balance",
          notes: p.reorderLevel > 0 ? `Reorder level: ${p.reorderLevel}` : "",
        });
      }
    }

    for (const m of movements) {
      const matched =
        (m.productId ? productByKey.get(m.productId) : undefined) ||
        (m.productCode ? productByKey.get(m.productCode.toUpperCase()) : undefined) ||
        productByKey.get(m.productName.trim().toLowerCase());
      raw.push({
        id: `mov-${m._id}`,
        date: m.date,
        source: "manual",
        type: m.type,
        reason: m.reason,
        productId: matched?._id || m.productId,
        productCode: matched?.code || m.productCode || "",
        productName: matched?.name || m.productName,
        qty: m.qty,
        batchNo: m.batchNo || "",
        mfgDate: m.mfgDate || "",
        expiryDate: m.expiryDate || "",
        expiryAlert: m.expiryAlert || "none",
        costPerUnit: m.costPerUnit,
        totalCost: m.totalCost,
        supplierOrParty: m.supplierOrParty || "",
        notes: m.notes || "",
        movement: m,
      });
    }

    for (const ord of orders) {
      if (ord.orderStatus !== "Shipped" && ord.orderStatus !== "Delivered") {
        continue;
      }
      const dispatchDate = ord.shipDate || ord.orderDate;
      const dispatchNote = [ord.courier, ord.awbNumber]
        .filter(Boolean)
        .join(" · ");
      ord.items.forEach((item, idx) => {
        const matched =
          (item.productId ? productByKey.get(item.productId) : undefined) ||
          (item.productCode
            ? productByKey.get(item.productCode.toUpperCase())
            : undefined) ||
          productByKey.get(item.productName.trim().toLowerCase());
        raw.push({
          id: `ord-${ord._id}-${idx}`,
          date: dispatchDate,
          source: "order",
          type: "OUT",
          reason: `Order Dispatch (${ord.orderStatus})`,
          productId: matched?._id || item.productId,
          productCode: matched?.code || item.productCode || "",
          productName: matched?.name || item.productName,
          qty: item.qty,
          batchNo: "",
          mfgDate: "",
          expiryDate: "",
          expiryAlert: "none",
          costPerUnit: item.unitCost,
          totalCost: Math.round(item.qty * item.unitCost * 100) / 100,
          supplierOrParty: `#${ord.orderId} · ${ord.customerName}`,
          notes: dispatchNote || ord.paymentMode || "Auto-deducted from order",
          order: ord,
        });
      });
    }

    const sourceOrder = { opening: 0, manual: 1, order: 2 };
    const chrono = [...raw].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const sDiff = sourceOrder[a.source] - sourceOrder[b.source];
      if (sDiff !== 0) return sDiff;
      if (a.source === "order" && b.source === "order") {
        return (a.order?.orderId || 0) - (b.order?.orderId || 0);
      }
      return a.id.localeCompare(b.id);
    });

    const runningByProduct = new Map<string, number>();
    const withBalance: StockLedgerRow[] = chrono.map((entry) => {
      const key =
        entry.productId || entry.productName.trim().toLowerCase();
      const prev = runningByProduct.get(key) || 0;
      const nextBal = entry.type === "IN" ? prev + entry.qty : prev - entry.qty;
      runningByProduct.set(key, nextBal);
      return { ...entry, balanceAfter: nextBal };
    });

    return withBalance.reverse();
  }, [products, orders, movements, openingDate]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
    );
  }, [products, productSearch]);

  const filteredMovements = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return ledgerEntries.filter((m) => {
      if (movementTypeFilter !== "All" && m.type !== movementTypeFilter)
        return false;
      if (movementSourceFilter !== "All" && m.source !== movementSourceFilter)
        return false;
      if (
        movementProductFilter !== "All" &&
        m.productName !== movementProductFilter
      )
        return false;
      if (q) {
        const hay = [
          m.productCode,
          m.productName,
          m.reason,
          m.batchNo,
          m.supplierOrParty,
          m.notes,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    ledgerEntries,
    movementTypeFilter,
    movementSourceFilter,
    movementProductFilter,
    ledgerSearch,
  ]);

  if (!data) return null;

  const totalStockValue = products.reduce(
    (s, p) => s + Math.max(0, p.stockValue),
    0,
  );
  const totalCurrentUnits = products.reduce(
    (s, p) => s + Math.max(0, p.currentStock),
    0,
  );
  const totalAvailableUnits = products.reduce(
    (s, p) => s + Math.max(0, p.availableToSell),
    0,
  );

  const handleExport = () => {
    if (activeTab === "products") {
      exportToCsv(
        `xico-products-stock-${todayDate}.csv`,
        [
          "Code",
          "Product Name",
          "MRP",
          "Selling Price",
          "Cost / Unit",
          "Opening Stock",
          "Stock IN",
          "Sold (Ship+Deliv)",
          "Other OUT",
          "Current Stock",
          "Booked (New+Conf)",
          "Available to Sell",
          "Reorder Level",
          "Status",
          "Stock Value",
          "Margin / Unit (ex-GST)",
          "Margin %",
        ],
        filteredProducts.map((p) => [
          p.code,
          p.name,
          p.mrp,
          p.sellingPrice,
          p.costPerUnit,
          p.openingStock,
          p.stockIn,
          p.sold,
          p.otherOut,
          p.currentStock,
          p.booked,
          p.availableToSell,
          p.reorderLevel,
          p.stockStatus,
          p.stockValue,
          p.marginPerUnit,
          (p.marginPercent * 100).toFixed(2) + "%",
        ]),
      );
    } else {
      exportToCsv(
        `xico-stock-ledger-${todayDate}.csv`,
        [
          "Date",
          "Source",
          "Type",
          "Reason",
          "Code",
          "Product",
          "Qty",
          "Balance After",
          "Batch No",
          "Mfg Date",
          "Expiry Date",
          "Cost / Unit",
          "Total Cost",
          "Supplier / Order / Party",
          "Notes",
        ],
        filteredMovements.map((m) => [
          m.date,
          m.source === "opening"
            ? "Opening Stock"
            : m.source === "order"
              ? `Order #${m.order?.orderId || ""}`
              : "Manual Entry",
          m.type,
          m.reason,
          m.productCode,
          m.productName,
          m.type === "IN" ? m.qty : -m.qty,
          m.balanceAfter,
          m.batchNo,
          m.mfgDate,
          m.expiryDate,
          m.costPerUnit,
          m.totalCost,
          m.supplierOrParty,
          m.notes,
        ]),
      );
    }
  };

  const productColumns: DataTableColumn<Product>[] = [
    {
      key: "code",
      header: "Code",
      width: "92px",
      stickyLeft: "0px",
      headerClassName: "shadow-[1px_0_0_#e5e7eb]",
      cellClassName: "shadow-[1px_0_0_#e5e7eb]",
      sortable: true,
      sortValue: (p) => p.code,
      render: (p) => (
        <span className="font-mono font-bold text-[#6b1d3a]">{p.code}</span>
      ),
    },
    {
      key: "name",
      header: "Product",
      width: "210px",
      stickyLeft: "92px",
      headerClassName: "shadow-[1px_0_0_#e5e7eb]",
      cellClassName: "shadow-[1px_0_0_#e5e7eb]",
      sortable: true,
      sortValue: (p) => p.name.toLowerCase(),
      render: (p) => (
        <span className="font-bold text-[#1f161a] block min-w-[175px]">
          {p.name}
        </span>
      ),
    },
    {
      key: "mrp",
      header: "MRP",
      align: "right",
      render: (p) => <span className="font-mono text-[#76626b]">{formatINR(p.mrp)}</span>,
    },
    {
      key: "price",
      header: "Price",
      align: "right",
      sortable: true,
      sortValue: (p) => p.sellingPrice,
      render: (p) => <span className="font-mono font-bold">{formatINR(p.sellingPrice)}</span>,
    },
    {
      key: "cost",
      header: "Cost",
      align: "right",
      render: (p) => <span className="font-mono text-[#5d4a52]">{formatINR(p.costPerUnit)}</span>,
    },
    {
      key: "open",
      header: "Open",
      align: "right",
      render: (p) => <span className="font-mono">{p.openingStock}</span>,
    },
    {
      key: "in",
      header: "In",
      align: "right",
      render: (p) => (
        <span className="font-mono text-emerald-700 font-bold">{p.stockIn}</span>
      ),
    },
    {
      key: "sold",
      header: "Sold",
      align: "right",
      render: (p) => <span className="font-mono">{p.sold}</span>,
    },
    {
      key: "out",
      header: "Out",
      align: "right",
      render: (p) => <span className="font-mono text-rose-700">{p.otherOut}</span>,
    },
    {
      key: "current",
      header: "Stock",
      align: "right",
      sortable: true,
      sortValue: (p) => p.currentStock,
      render: (p) => <span className="font-mono font-bold">{p.currentStock}</span>,
    },
    {
      key: "booked",
      header: "Booked",
      align: "right",
      render: (p) => <span className="font-mono text-amber-700">{p.booked}</span>,
    },
    {
      key: "avail",
      header: "Avail",
      align: "right",
      sortable: true,
      sortValue: (p) => p.availableToSell,
      render: (p) => (
        <span className="font-mono font-bold text-[#6b1d3a]">{p.availableToSell}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      sortable: true,
      sortValue: (p) => p.stockStatus,
      render: (p) => <StockStatusBadge status={p.stockStatus} />,
    },
    {
      key: "value",
      header: "Value",
      align: "right",
      sortable: true,
      sortValue: (p) => p.stockValue,
      render: (p) => <span className="font-mono font-bold">{formatINR(p.stockValue)}</span>,
    },
    {
      key: "margin",
      header: "Margin (ex-GST)",
      align: "right",
      render: (p) => (
        <span className="font-mono whitespace-nowrap">
          <strong className="text-emerald-700">{formatINR(p.marginPerUnit)}</strong>{" "}
          <span className="text-xs text-[#76626b]">({formatPercent(p.marginPercent)})</span>
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (p) => (
        <div className="inline-flex items-center gap-1 whitespace-nowrap">
          <button
            type="button"
            onClick={() => openProductModal(p)}
            className="p-1.5 rounded-md text-[#76626b] hover:text-[#6b1d3a] hover:bg-[#f5eff2]"
            title="Edit product"
          >
            <EditIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteProdTarget(p)}
            className="p-1.5 rounded-md text-[#76626b] hover:text-rose-600 hover:bg-rose-50"
            title="Delete product"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const movementColumns: DataTableColumn<StockLedgerRow>[] = [
    {
      key: "date",
      header: "Date",
      sortable: true,
      sortValue: (m) => m.date,
      render: (m) => (
        <span className="whitespace-nowrap font-medium">
          {formatDisplayDate(m.date)}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortable: true,
      sortValue: (m) => m.type,
      render: (m) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className={`px-2 py-0.5 rounded-md text-xs font-bold ${m.type === "IN"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
          >
            {m.type}
          </span>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${m.source === "order"
                ? "bg-[#f5eff2] text-[#6b1d3a]"
                : m.source === "opening"
                  ? "bg-[#fbf6ee] text-[#8a5d0e]"
                  : "bg-zinc-100 text-[#4c3740]"
              }`}
          >
            {m.source === "order"
              ? "Order"
              : m.source === "opening"
                ? "Opening"
                : "Manual"}
          </span>
        </div >
      ),
    },
    {
      key: "reason",
      header: "Reason",
      sortable: true,
      sortValue: (m) => m.reason.toLowerCase(),
      render: (m) => <span className="font-medium">{m.reason}</span>,
    },
    {
      key: "product",
      header: "Product",
      sortable: true,
      sortValue: (m) => m.productName.toLowerCase(),
      render: (m) => (
        <div>
          <div className="font-bold text-[#1f161a]">{m.productName}</div>
          {m.productCode && (
            <div className="text-xs font-mono text-[#76626b]">
              {m.productCode}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "qty",
      header: "Qty",
      align: "right",
      sortable: true,
      sortValue: (m) => (m.type === "IN" ? m.qty : -m.qty),
      render: (m) => (
        <span
          className={`font-mono font-bold whitespace-nowrap ${m.type === "IN" ? "text-emerald-700" : "text-rose-700"
            }`}
        >
          {m.type === "IN" ? `+${m.qty}` : `-${m.qty}`}
        </span>
      ),
    },
    {
      key: "balance",
      header: "Stock Bal.",
      align: "right",
      sortable: true,
      sortValue: (m) => m.balanceAfter,
      render: (m) => (
        <span className="font-mono font-bold text-[#1f161a]">
          {m.balanceAfter}
        </span>
      ),
    },
    {
      key: "batch",
      header: "Batch / Expiry",
      render: (m) => (
        <div className="whitespace-nowrap">
          <div className="font-mono text-xs">{m.batchNo || "—"}</div>
          {m.expiryDate && (
            <span
              className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-xs font-bold ${m.expiryAlert === "expired"
                ? "bg-rose-100 text-rose-800"
                : m.expiryAlert === "expiring_soon"
                  ? "bg-amber-100 text-amber-800"
                  : "text-[#76626b]"
                }`}
            >
              Exp: {formatDisplayDate(m.expiryDate)}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "totalCost",
      header: "Total Cost",
      align: "right",
      sortable: true,
      sortValue: (m) => m.totalCost,
      render: (m) => (
        <span className="font-mono font-bold">{formatINR(m.totalCost)}</span>
      ),
    },
    {
      key: "party",
      header: "Party / Order",
      render: (m) => (
        <div>
          <div className="font-medium text-[#1f161a]">
            {m.supplierOrParty || "—"}
          </div>
          {m.notes && <div className="text-xs text-[#76626b]">{m.notes}</div>}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (m) =>
        m.source === "manual" && m.movement ? (
          <div className="inline-flex items-center gap-1 whitespace-nowrap">
            <button
              type="button"
              onClick={() => openStockModal(m.movement!)}
              className="p-1.5 rounded-md text-[#76626b] hover:text-[#6b1d3a] hover:bg-[#f5eff2]"
              title="Edit movement"
            >
              <EditIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteMovTarget(m.movement!)}
              className="p-1.5 rounded-md text-[#76626b] hover:text-rose-600 hover:bg-rose-50"
              title="Delete movement"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        ) : m.source === "order" && m.order ? (
          <button
            type="button"
            onClick={() => openOrderModal(m.order!)}
            className="px-2.5 py-1 rounded-md border border-[#e6dfe3] bg-white hover:bg-[#f5eff2] text-xs font-semibold text-[#6b1d3a] whitespace-nowrap"
            title={`Open Order #${m.order.orderId}`}
          >
            Order #{m.order.orderId}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              const p = products.find((prod) => prod._id === m.productId);
              if (p) openProductModal(p);
            }}
            className="px-2.5 py-1 rounded-md border border-[#e6dfe3] bg-white hover:bg-[#f5eff2] text-xs font-semibold text-[#5d4a52] whitespace-nowrap"
            title="Edit opening stock in Product"
          >
            Edit SKU
          </button>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h1 className="text-2xl font-bold text-[#1f161a]">
            Inventory & Products
          </h1>
          <p className="text-sm text-[#5d4a52]">
            Live godown stock, product margins, and stock ledger movements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            onClick={() => openStockModal(null)}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#c89b3c] bg-[#fbf5e8] hover:bg-[#f5e9cb] text-xs font-bold text-[#5a400a]"
          >
            <PlusIcon className="w-4 h-4" />
            Stock In / Out
          </button>
          <button
            type="button"
            onClick={() => openProductModal(null)}
            className="h-9 inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-xs font-bold text-white"
          >
            <PlusIcon className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Active SKUs</div>
          <div className="mt-1 text-2xl font-bold font-mono">{products.length}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">In Stock Units</div>
          <div className="mt-1 text-2xl font-bold font-mono">{totalCurrentUnits}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Available to Sell</div>
          <div className="mt-1 text-2xl font-bold font-mono text-emerald-700">
            {totalAvailableUnits}
          </div>
        </div>
          <div className="rounded-xl bg-[#fdfaf3] border border-[#ede3c8] px-4 py-3.5">
            <div className="text-xs font-bold uppercase text-[#8a5d0e]">Stock Value (Cost)</div>
            <div className="mt-1 text-2xl font-bold font-mono text-[#6b1d3a]">
              {formatINR(totalStockValue)}
            </div>
          </div>
        </div>

        {/* Tabs */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#eff0f3] border border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setActiveTab("products")}
        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === "products"
                ? "bg-white text-[#6b1d3a] shadow-xs"
                : "text-[#5c4b53] hover:text-[#1f161a]"
                }`}
            >
              Products & Live Stock ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("movements")}
        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === "movements"
                ? "bg-white text-[#6b1d3a] shadow-xs"
                : "text-[#5c4b53] hover:text-[#1f161a]"
                }`}
            >
              Stock Ledger ({ledgerEntries.length})
            </button>
          </div>

          {activeTab === "products" ? (
            <DataTable
              key={`prod-${productSearch}`}
              data={filteredProducts}
              columns={productColumns}
              rowKey={(p) => p._id}
              defaultPageSize={10}
              emptyMessage="No products match your search."
              toolbar={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="w-full sm:w-72">
                    <Input
                      inputSize="sm"
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search SKU code or product name..."
                      leftAddon={<SearchIcon className="w-3.5 h-3.5" />}
                    />
                  </div>
                  <div className="text-xs text-[#5d4a52]">
                    Sold & booked quantities update automatically from orders
                  </div>
                </div>
              }
              footer={
                filteredProducts.length > 0 ? (
                  <tr>
                    <td className="px-4 py-3 text-[#6b1d3a]" colSpan={9}>
                      Total ({filteredProducts.length} products)
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {filteredProducts.reduce((s, p) => s + p.currentStock, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-amber-700">
                      {filteredProducts.reduce((s, p) => s + p.booked, 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#6b1d3a]">
                      {filteredProducts.reduce((s, p) => s + p.availableToSell, 0)}
                    </td>
                    <td />
                    <td className="px-4 py-3 text-right font-mono text-[#1f161a]">
                      {formatINR(
                        filteredProducts.reduce(
                          (s, p) => s + Math.max(0, p.stockValue),
                          0,
                        ),
                      )}
                    </td>
                    <td colSpan={2} />
                  </tr>
                ) : undefined
              }
            />
          ) : (
            <DataTable
              key={`mov-${movementTypeFilter}-${movementSourceFilter}-${movementProductFilter}-${ledgerSearch}`}
              data={filteredMovements}
              columns={movementColumns}
              rowKey={(m) => m.id}
              defaultPageSize={10}
              emptyMessage="No stock movements match the active filters."
              toolbar={
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="w-full sm:w-56">
                    <Input
                      inputSize="sm"
                      type="text"
                      value={ledgerSearch}
                      onChange={(e) => setLedgerSearch(e.target.value)}
                      placeholder="Search product, order #, batch..."
                      leftAddon={<SearchIcon className="w-3.5 h-3.5" />}
                    />
                  </div>

                  <div className="w-40">
                    <Select
                      size="sm"
                      value={movementTypeFilter}
                      onChange={(val) =>
                        setMovementTypeFilter(val as "All" | "IN" | "OUT")
                      }
                      options={[
                        { value: "All", label: "All Types (In & Out)" },
                        { value: "IN", label: "Stock In Only", badge: "IN" },
                        { value: "OUT", label: "Stock Out Only", badge: "OUT" },
                      ]}
                    />
                  </div>

                  <div className="w-44">
                    <Select
                      size="sm"
                      value={movementSourceFilter}
                      onChange={(val) =>
                        setMovementSourceFilter(
                          val as "All" | "manual" | "order" | "opening",
                        )
                      }
                      options={[
                        { value: "All", label: "All Sources" },
                        { value: "manual", label: "Manual In / Out" },
                        { value: "order", label: "Order Dispatches" },
                        { value: "opening", label: "Opening Stock" },
                      ]}
                    />
                  </div>

                  <div className="w-56">
                    <Select
                      size="sm"
                      value={movementProductFilter}
                      onChange={setMovementProductFilter}
                      options={[
                        { value: "All", label: "All Products" },
                        ...products.map((p) => ({ value: p.name, label: p.name })),
                      ]}
                    />
                  </div>
                </div>
              }
              footer={
                filteredMovements.length > 0 ? (
                  <tr>
                    <td className="px-4 py-3 text-[#6b1d3a]" colSpan={4}>
                      Summary ({filteredMovements.length} entries · IN +
                      {filteredMovements
                        .filter((m) => m.type === "IN")
                        .reduce((s, m) => s + m.qty, 0)}{" "}
                      / OUT -
                      {filteredMovements
                        .filter((m) => m.type === "OUT")
                        .reduce((s, m) => s + m.qty, 0)}
                      )
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {(() => {
                        const net = filteredMovements.reduce(
                          (s, m) => s + (m.type === "IN" ? m.qty : -m.qty),
                          0,
                        );
                        return `${net >= 0 ? "+" : ""}${net}`;
                      })()}
                    </td>
                    <td />
                    <td />
                    <td className="px-4 py-3 text-right font-mono text-[#1f161a]">
                      {formatINR(
                        filteredMovements.reduce((s, m) => s + m.totalCost, 0),
                      )}
                    </td>
                    <td colSpan={2} />
                  </tr>
                ) : undefined
              }
            />
          )}

          <ConfirmDialog
            open={Boolean(deleteProdTarget)}
            title="Delete Product"
            message={
              deleteProdTarget
                ? `Delete product "${deleteProdTarget.name}" (${deleteProdTarget.code})? Only products not referenced by existing orders or stock logs can be removed.`
                : ""
            }
            confirmLabel="Delete"
            loading={deleting}
            onConfirm={async () => {
              if (!deleteProdTarget) return;
              try {
                setDeleting(true);
                await deleteProduct(deleteProdTarget._id);
                setDeleteProdTarget(null);
              } catch (err) {
                notify(
                  err instanceof Error ? err.message : "Could not delete product",
                  "error",
                );
              } finally {
                setDeleting(false);
              }
            }}
            onCancel={() => setDeleteProdTarget(null)}
          />

          <ConfirmDialog
            open={Boolean(deleteMovTarget)}
            title="Delete Stock Movement"
            message={
              deleteMovTarget
                ? `Delete ${deleteMovTarget.type} entry for ${deleteMovTarget.productName} (${deleteMovTarget.qty} units)?`
                : ""
            }
            confirmLabel="Delete"
            loading={deleting}
            onConfirm={async () => {
              if (!deleteMovTarget) return;
              try {
                setDeleting(true);
                await deleteStockMovement(deleteMovTarget._id);
                setDeleteMovTarget(null);
              } catch (err) {
                notify(
                  err instanceof Error ? err.message : "Could not delete movement",
                  "error",
                );
              } finally {
                setDeleting(false);
              }
            }}
            onCancel={() => setDeleteMovTarget(null)}
          />
        </div >
        );
  }
