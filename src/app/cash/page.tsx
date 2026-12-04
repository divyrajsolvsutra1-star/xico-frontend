"use client";

import React, { useMemo, useState } from "react";
import { useXico } from "@/context/XicoContext";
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
import { exportToCsv, formatDisplayDate, formatINR } from "@/lib/format";
import type { CashTransaction } from "@/types/xico";

export default function CashPage() {
  const { data, openCashModal, deleteCash, notify, todayDate } = useXico();

  const [typeFilter, setTypeFilter] = useState<"All" | "IN" | "OUT">("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [modeFilter, setModeFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CashTransaction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const transactions = useMemo(
    () => data?.cashTransactions || [],
    [data?.cashTransactions],
  );
  const settings = data?.settings;
  const cashAndStock = data?.dashboard.cashAndStock;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((c) => {
      if (typeFilter !== "All" && c.type !== typeFilter) return false;
      if (categoryFilter !== "All" && c.category !== categoryFilter) return false;
      if (modeFilter !== "All" && c.mode !== modeFilter) return false;
      if (q) {
        const hay = [
          c.category,
          c.description,
          c.party,
          c.mode,
          c.referenceNo,
          c.notes,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, modeFilter, search]);

  if (!data || !cashAndStock) return null;

  const handleExport = () => {
    exportToCsv(
      `xico-cash-register-${todayDate}.csv`,
      [
        "Date",
        "Type",
        "Category",
        "Description",
        "Paid To / Received From",
        "Mode",
        "Order ID / Bill No",
        "Amount",
        "Cash IN",
        "Cash OUT",
        "Running Balance",
        "Notes",
      ],
      filtered.map((c) => [
        c.date,
        c.type,
        c.category,
        c.description,
        c.party,
        c.mode,
        c.referenceNo,
        c.amount,
        c.cashIn,
        c.cashOut,
        c.balance,
        c.notes,
      ]),
    );
  };

  const columns: DataTableColumn<CashTransaction>[] = [
    {
      key: "date",
      header: "Date",
      sortable: true,
      sortValue: (c) => c.date,
      render: (c) => (
        <span className="whitespace-nowrap font-medium">
          {formatDisplayDate(c.date)}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortable: true,
      sortValue: (c) => c.type,
      render: (c) => (
        <span
          className={`px-2 py-0.5 rounded-md text-xs font-bold ${c.type === "IN"
            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
            : "bg-rose-50 text-rose-700 border border-rose-200"
            }`}
        >
          {c.type}
        </span>
      ),
    },
    {
      key: "category",
      header: "Category",
      sortable: true,
      sortValue: (c) => c.category.toLowerCase(),
      render: (c) => <span className="font-bold">{c.category}</span>,
    },
    {
      key: "description",
      header: "Description",
      render: (c) => (
        <div className="min-w-[200px]">
          <div>{c.description || "—"}</div>
          {c.notes && <div className="text-xs text-[#76626b]">{c.notes}</div>}
        </div>
      ),
    },
    {
      key: "party",
      header: "Party",
      render: (c) => <span>{c.party || "—"}</span>,
    },
    {
      key: "mode",
      header: "Mode / Ref",
      render: (c) => (
        <div className="whitespace-nowrap">
          <div className="font-medium">{c.mode || "—"}</div>
          {c.referenceNo && (
            <div className="text-xs font-mono text-[#76626b]">
              Ref: {c.referenceNo}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "cashIn",
      header: "Cash In",
      align: "right",
      sortable: true,
      sortValue: (c) => c.cashIn,
      render: (c) => (
        <span className="font-mono font-bold text-emerald-700">
          {c.cashIn > 0 ? formatINR(c.cashIn) : "—"}
        </span>
      ),
    },
    {
      key: "cashOut",
      header: "Cash Out",
      align: "right",
      sortable: true,
      sortValue: (c) => c.cashOut,
      render: (c) => (
        <span className="font-mono font-bold text-rose-700">
          {c.cashOut > 0 ? formatINR(c.cashOut) : "—"}
        </span>
      ),
    },
    {
      key: "balance",
      header: "Balance",
      align: "right",
      render: (c) => (
        <span className="font-mono font-bold text-[#1f161a]">
          {formatINR(c.balance)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (c) => (
        <div className="inline-flex items-center gap-1 whitespace-nowrap">
          <button
            type="button"
            onClick={() => openCashModal(c)}
            className="p-1.5 rounded-md text-[#76626b] hover:text-[#6b1d3a] hover:bg-[#f5eff2]"
            title="Edit entry"
          >
            <EditIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(c)}
            className="p-1.5 rounded-md text-[#76626b] hover:text-rose-600 hover:bg-rose-50"
            title="Delete entry"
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
          <h1 className="text-2xl font-bold text-[#1f161a]">Cash Register</h1>
          <p className="text-sm text-[#5d4a52]">
            Track incoming payments, business expenses, and running cash balance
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
            onClick={() => openCashModal(null)}
            className="h-9 inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-xs font-bold text-white"
          >
            <PlusIcon className="w-4 h-4" />
            New Entry
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Opening Balance</div>
          <div className="mt-1 text-2xl font-bold font-mono">
            {formatINR(cashAndStock.openingCashBalance)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Total Cash In</div>
          <div className="mt-1 text-2xl font-bold font-mono text-emerald-700">
            {formatINR(cashAndStock.totalCashIn)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] px-4 py-3.5">
          <div className="text-xs font-bold uppercase text-[#5d4a52]">Total Cash Out</div>
          <div className="mt-1 text-2xl font-bold font-mono text-rose-700">
            {formatINR(cashAndStock.totalCashOut)}
          </div>
        </div>
            <div className="rounded-xl bg-[#fdf6f8] border border-[#ecd5de] px-4 py-3.5">
              <div className="text-xs font-bold uppercase text-[#6b1d3a]">Current Balance</div>
              <div className="mt-1 text-2xl font-bold font-mono text-[#6b1d3a]">
                {formatINR(cashAndStock.cashBalance)}
              </div>
            </div>
          </div>

          <DataTable
            key={`${typeFilter}-${categoryFilter}-${modeFilter}-${search}`}
            data={filtered}
            columns={columns}
            rowKey={(c) => c._id}
            defaultPageSize={10}
            emptyMessage="No cash transactions match your filters."
            toolbar={
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex-1 min-w-[220px]">
                  <Input
                    inputSize="sm"
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search description, party, bill no, notes..."
                    leftAddon={<SearchIcon className="w-3.5 h-3.5" />}
                  />
                </div>

                <div className="w-36">
                  <Select
                    size="sm"
                    value={typeFilter}
                    onChange={(val) => setTypeFilter(val as "All" | "IN" | "OUT")}
                    options={[
                      { value: "All", label: "All Types" },
                      { value: "IN", label: "Cash In", badge: "IN" },
                      { value: "OUT", label: "Cash Out", badge: "OUT" },
                    ]}
                  />
                </div>

                <div className="w-52">
                  <Select
                    size="sm"
                    value={categoryFilter}
                    onChange={setCategoryFilter}
                    options={[
                      { value: "All", label: "All Categories" },
                      ...(settings?.cashCategories || []).map((c) => ({
                        value: c.name,
                        label: c.name,
                        badge: c.defaultType,
                      })),
                    ]}
                  />
                </div>

                <div className="w-40">
                  <Select
                    size="sm"
                    value={modeFilter}
                    onChange={setModeFilter}
                    options={[
                      { value: "All", label: "All Modes" },
                      ...(settings?.cashModes || []).map((m) => ({
                        value: m,
                        label: m,
                      })),
                    ]}
                  />
                </div>
              </div>
            }
            footer={
              filtered.length > 0 ? (
                <tr>
                  <td className="px-4 py-3 text-[#6b1d3a]" colSpan={6}>
                    Filtered Total ({filtered.length} entries)
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-700">
                    {formatINR(filtered.reduce((s, c) => s + c.cashIn, 0))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-rose-700">
                    {formatINR(filtered.reduce((s, c) => s + c.cashOut, 0))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#6b1d3a]">
                    {formatINR(
                      filtered.reduce((s, c) => s + c.cashIn - c.cashOut, 0),
                    )}
                  </td>
                  <td />
                </tr>
              ) : undefined
            }
          />

          <ConfirmDialog
            open={Boolean(deleteTarget)}
            title="Delete Cash Entry"
            message={
              deleteTarget
                ? `Delete ${deleteTarget.type} entry (${deleteTarget.category} · ${formatINR(deleteTarget.amount)})? Running balances will recalculate automatically.`
                : ""
            }
            confirmLabel="Delete"
            loading={deleting}
            onConfirm={async () => {
              if (!deleteTarget) return;
              try {
                setDeleting(true);
                await deleteCash(deleteTarget._id);
                setDeleteTarget(null);
              } catch (err) {
                notify(
                  err instanceof Error ? err.message : "Failed to delete entry",
                  "error",
                );
              } finally {
                setDeleting(false);
              }
            }}
            onCancel={() => setDeleteTarget(null)}
          />
        </div>
        );
}
