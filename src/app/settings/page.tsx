"use client";

import React, { useMemo, useState } from "react";
import {
  useXico,
  type MasterKey,
  type MasterModalOptions,
} from "@/context/XicoContext";
import {
  CashIcon,
  CreditCardIcon,
  EditIcon,
  LayersIcon,
  OrdersIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon,
  StockIcon,
  TagIcon,
  TrashIcon,
  TruckIcon,
  UsersIcon,
} from "@/components/Icons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { DatePicker } from "@/components/ui/DatePicker";
import { Input } from "@/components/ui/Input";
import { formatINR } from "@/lib/format";
import {
  sanitizePhoneInput,
  validateEmail,
  validatePhone,
} from "@/lib/validation";
import type {
  BootstrapPayload,
  CashCategoryConfig,
  Settings,
  StockReasonConfig,
} from "@/types/xico";

type SectionKey =
  | "general"
  | "leadSources"
  | "telecallers"
  | "couriers"
  | "paymentModes"
  | "cashModes"
  | "cashCategories"
  | "stockReasons"
  | "orderStatuses";

const SECTIONS: {
  key: SectionKey;
  label: string;
  singular?: string;
  moduleTag: string;
  group: "config" | "masters";
}[] = [
    { key: "general", label: "Business & Tax", moduleTag: "Global Profile", group: "config" },
    { key: "leadSources", label: "Lead Sources", singular: "Lead Source", moduleTag: "Order Book", group: "masters" },
    { key: "telecallers", label: "Telecallers", singular: "Telecaller", moduleTag: "Order Book", group: "masters" },
    { key: "couriers", label: "Courier Partners", singular: "Courier Partner", moduleTag: "Dispatch", group: "masters" },
    { key: "paymentModes", label: "Order Payment Modes", singular: "Payment Mode", moduleTag: "Order Book", group: "masters" },
    { key: "cashModes", label: "Cash Payment Modes", singular: "Payment Mode", moduleTag: "Cash Register", group: "masters" },
    { key: "cashCategories", label: "Cash Categories", singular: "Cash Category", moduleTag: "Cash Register", group: "masters" },
    { key: "stockReasons", label: "Stock Reasons", singular: "Stock Reason", moduleTag: "Stock Ledger", group: "masters" },
    { key: "orderStatuses", label: "Order Statuses", moduleTag: "Order Workflow", group: "masters" },
  ];

interface MasterRow {
  idx: number;
  name: string;
  defaultType?: "IN" | "OUT";
  usageCount: number;
  usageUnit: string;
}

export default function SettingsPage() {
  const { data, saveSettings, openMasterModal, notify } = useXico();
  if (!data) return null;

  return (
    <SettingsConsole
      key={JSON.stringify(data.settings)}
      data={data}
      s={data.settings}
      saveSettings={saveSettings}
      openMasterModal={openMasterModal}
      notify={notify}
    />
  );
}

function SettingsConsole({
  data,
  s,
  saveSettings,
  openMasterModal,
  notify,
}: {
  data: BootstrapPayload;
  s: Settings;
  saveSettings: (payload: Partial<Settings>) => Promise<void>;
  openMasterModal: (options: MasterModalOptions) => void;
  notify: (msg: string, type?: "success" | "error" | "info") => void;
}) {
  const [activeSection, setActiveSection] = useState<SectionKey>("general");

  // General form state
  const [businessName, setBusinessName] = useState(s.businessName || "Xiko");
  const [tagline, setTagline] = useState(s.tagline || "THE ART OF BEAUTY");
  const [businessPhone, setBusinessPhone] = useState(s.businessPhone || "");
  const [businessEmail, setBusinessEmail] = useState(s.businessEmail || "");
  const [reportStartDate, setReportStartDate] = useState(
    s.reportStartDate || "2026-11-01",
  );
  const [gstPercent, setGstPercent] = useState(
    String(Math.round((s.gstRate ?? 0.18) * 10000) / 100),
  );
  const [openingCashBalance, setOpeningCashBalance] = useState(
    String(s.openingCashBalance ?? 0),
  );
  const [generalErrors, setGeneralErrors] = useState<
    Record<string, string | undefined>
  >({});
  const [savingGeneral, setSavingGeneral] = useState(false);

  // Master table search & delete state
  const [masterSearch, setMasterSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    index: number;
    label: string;
  } | null>(null);

  const countForSection = (key: SectionKey): number | null => {
    switch (key) {
      case "leadSources":
        return s.leadSources.length;
      case "telecallers":
        return s.telecallers.length;
      case "couriers":
        return s.couriers.length;
      case "paymentModes":
        return s.paymentModes.length;
      case "cashModes":
        return s.cashModes.length;
      case "cashCategories":
        return s.cashCategories.length;
      case "stockReasons":
        return s.stockReasons.length;
      case "orderStatuses":
        return s.orderStatuses.length;
      default:
        return null;
    }
  };

  const switchSection = (key: SectionKey) => {
    setActiveSection(key);
    setMasterSearch("");
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string | undefined> = {};
    if (!businessName.trim()) errs.businessName = "Business name is required.";
    const phoneErr = validatePhone(businessPhone, false);
    if (phoneErr) errs.businessPhone = phoneErr;
    const emailErr = validateEmail(businessEmail, false);
    if (emailErr) errs.businessEmail = emailErr;
    if (!reportStartDate) {
      errs.reportStartDate = "Report start date is required.";
    }
    const gstNum = Number(gstPercent);
    if (
      !gstPercent.trim() ||
      !Number.isFinite(gstNum) ||
      gstNum < 0 ||
      gstNum > 100
    ) {
      errs.gstPercent = "GST must be between 0% and 100%.";
    }
    setGeneralErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    try {
      setSavingGeneral(true);
      await saveSettings({
        businessName: businessName.trim(),
        tagline: tagline.trim(),
        businessPhone: businessPhone.trim(),
        businessEmail: businessEmail.trim().toLowerCase(),
        reportStartDate,
        gstRate: gstNum / 100,
        openingCashBalance: Number(openingCashBalance) || 0,
      });
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save settings",
        "error",
      );
    } finally {
      setSavingGeneral(false);
    }
  };

  const isSimpleList =
    activeSection === "leadSources" ||
    activeSection === "telecallers" ||
    activeSection === "couriers" ||
    activeSection === "paymentModes" ||
    activeSection === "cashModes";

  const isTypedList =
    activeSection === "cashCategories" || activeSection === "stockReasons";

  const currentSimpleItems: string[] = useMemo(() => {
    if (activeSection === "leadSources") return s.leadSources;
    if (activeSection === "telecallers") return s.telecallers;
    if (activeSection === "couriers") return s.couriers;
    if (activeSection === "paymentModes") return s.paymentModes;
    if (activeSection === "cashModes") return s.cashModes;
    return [];
  }, [activeSection, s]);

  const currentTypedItems: (CashCategoryConfig | StockReasonConfig)[] = useMemo(() => {
    if (activeSection === "cashCategories") return s.cashCategories;
    if (activeSection === "stockReasons") return s.stockReasons;
    return [];
  }, [activeSection, s]);

  const activeMeta = SECTIONS.find((sec) => sec.key === activeSection)!;

  const usageStats = useMemo(() => {
    const counts = new Map<string, number>();
    let unit = "records";

    if (activeSection === "leadSources") {
      unit = "orders";
      for (const o of data.orders) {
        const k = (o.leadSource || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else if (activeSection === "telecallers") {
      unit = "orders";
      for (const o of data.orders) {
        const k = (o.telecaller || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else if (activeSection === "couriers") {
      unit = "orders";
      for (const o of data.orders) {
        const k = (o.courier || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else if (activeSection === "paymentModes") {
      unit = "orders";
      for (const o of data.orders) {
        const k = (o.paymentMode || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else if (activeSection === "cashModes") {
      unit = "entries";
      for (const c of data.cashTransactions) {
        const k = (c.mode || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else if (activeSection === "cashCategories") {
      unit = "entries";
      for (const c of data.cashTransactions) {
        const k = (c.category || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    } else if (activeSection === "stockReasons") {
      unit = "entries";
      for (const m of data.stockMovements) {
        const k = (m.reason || "").trim().toLowerCase();
        if (k) counts.set(k, (counts.get(k) || 0) + 1);
      }
    }

    return { counts, unit };
  }, [activeSection, data.orders, data.cashTransactions, data.stockMovements]);

  const masterRows: MasterRow[] = useMemo(() => {
    const q = masterSearch.trim().toLowerCase();
    if (isSimpleList) {
      return currentSimpleItems
        .map((name, idx) => ({
          idx,
          name,
          usageCount: usageStats.counts.get(name.trim().toLowerCase()) || 0,
          usageUnit: usageStats.unit,
        }))
        .filter((r) => !q || r.name.toLowerCase().includes(q));
    }
    if (isTypedList) {
      return currentTypedItems
        .map((item, idx) => ({
          idx,
          name: item.name,
          defaultType: item.defaultType,
          usageCount: usageStats.counts.get(item.name.trim().toLowerCase()) || 0,
          usageUnit: usageStats.unit,
        }))
        .filter((r) => !q || r.name.toLowerCase().includes(q));
    }
    return [];
  }, [
    isSimpleList,
    isTypedList,
    currentSimpleItems,
    currentTypedItems,
    masterSearch,
    usageStats,
  ]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setBusy(true);
      if (isSimpleList) {
        const next = currentSimpleItems.filter((_, i) => i !== deleteTarget.index);
        await saveSettings({ [activeSection]: next });
      } else if (isTypedList) {
        const next = currentTypedItems.filter((_, i) => i !== deleteTarget.index);
        await saveSettings({ [activeSection]: next });
      }
      setDeleteTarget(null);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to delete item",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const masterColumns: DataTableColumn<MasterRow>[] = [
    {
      key: "sr",
      header: "#",
      width: "64px",
      render: (r) => (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#f5eff2] text-xs font-bold text-[#6b1d3a] tabular-nums">
          {r.idx + 1}
        </span>
      ),
    },
    {
      key: "name",
      header: "Entry Name",
      sortable: true,
      sortValue: (r) => r.name.toLowerCase(),
      render: (r) => (
        <span className="font-semibold text-[#1f161a]">{r.name}</span>
      ),
    },
    {
      key: "module",
      header: "Used In",
      render: () => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#f6f3f5] border border-[#e6dfe3] text-xs font-semibold text-[#4c3740]">
          {activeMeta.moduleTag}
        </span>
      ),
    },
    {
      key: "usage",
      header: "Records",
      sortable: true,
      sortValue: (r) => r.usageCount,
      render: (r) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${r.usageCount > 0
            ? "bg-[#fbf6ee] text-[#8a5d0e] border border-[#e8d5a8]"
            : "bg-zinc-50 text-[#76626b] border border-[#e6dfe3]"
            }`}
        >
          {r.usageCount} {r.usageCount === 1 ? r.usageUnit.replace(/s$/, "").replace(/ie$/, "y") : r.usageUnit}
        </span>
      ),
    },
    ...(isTypedList
      ? [
        {
          key: "type",
          header: "Default Type",
          width: "140px",
          sortable: true,
          sortValue: (r: MasterRow) => r.defaultType || "",
          render: (r: MasterRow) => (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${r.defaultType === "IN"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-rose-50 text-rose-700 border border-rose-200"
                }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${r.defaultType === "IN" ? "bg-emerald-500" : "bg-rose-500"
                  }`}
              />
              {r.defaultType}
            </span>
          ),
        },
      ]
      : []),
    {
      key: "status",
      header: "Status",
      width: "120px",
      render: () => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          ACTIVE
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      width: "110px",
      render: (r) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              openMasterModal({
                masterKey: activeSection as MasterKey,
                initialName: r.name,
                initialType: r.defaultType,
                editingIndex: r.idx,
              })
            }
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#e6dfe3] bg-white text-[#5d4a52] hover:text-[#6b1d3a] hover:border-[#6b1d3a]/40 hover:bg-[#f5eff2] transition-colors"
            title="Edit"
          >
            <EditIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget({ index: r.idx, label: r.name })}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[#e6dfe3] bg-white text-[#5d4a52] hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 transition-colors"
            title="Delete"
          >
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const STATUS_DESCRIPTIONS: Record<string, string> = {
    New: "Reserves stock under Booked; order remains open",
    Confirmed: "Reserves stock under Booked; awaiting dispatch",
    Shipped: "Deducted from godown Current Stock as Sold",
    Delivered: "Deducted from godown stock; realizes ex-GST order profit",
    RTO: "Restores godown count; records negative courier cost as profit",
    Cancelled: "Excluded from order totals, active revenue, and stock deductions",
  };

  const statusRows = s.orderStatuses.map((name, idx) => ({
    id: idx + 1,
    name,
    count: data.orders.filter((o) => o.orderStatus === name).length,
    desc: STATUS_DESCRIPTIONS[name] || "Workflow status",
  }));

  const statusColumns: DataTableColumn<(typeof statusRows)[number]>[] = [
    {
      key: "id",
      header: "#",
      width: "64px",
      render: (r) => (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#f5eff2] text-xs font-bold text-[#6b1d3a] tabular-nums">
          {r.id}
        </span>
      ),
    },
    {
      key: "name",
      header: "Status",
      width: "150px",
      render: (r) => <span className="font-bold text-[#1f161a]">{r.name}</span>,
    },
    {
      key: "orders",
      header: "Orders",
      width: "120px",
      render: (r) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fbf6ee] text-[#8a5d0e] border border-[#e8d5a8] tabular-nums">
          {r.count} {r.count === 1 ? "order" : "orders"}
        </span>
      ),
    },
    {
      key: "desc",
      header: "Stock & Profit Impact",
      render: (r) => <span className="text-[#4c3740]">{r.desc}</span>,
    },
  ];

  const totalMasterOptions =
    s.leadSources.length +
    s.telecallers.length +
    s.couriers.length +
    s.paymentModes.length +
    s.cashModes.length +
    s.cashCategories.length +
    s.stockReasons.length;

  const sectionIcon = (key: SectionKey, active: boolean) => {
    const cls = `w-4 h-4 shrink-0 ${active ? "text-[#6b1d3a]" : "text-[#8e7480]"
      }`;
    switch (key) {
      case "general":
        return <SettingsIcon className={cls} />;
      case "leadSources":
        return <TagIcon className={cls} />;
      case "telecallers":
        return <UsersIcon className={cls} />;
      case "couriers":
        return <TruckIcon className={cls} />;
      case "paymentModes":
        return <CreditCardIcon className={cls} />;
      case "cashModes":
        return <CashIcon className={cls} />;
      case "cashCategories":
        return <LayersIcon className={cls} />;
      case "stockReasons":
        return <StockIcon className={cls} />;
      default:
        return <OrdersIcon className={cls} />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1f161a]">
            Settings & Masters
          </h1>
          <p className="text-sm text-[#5d4a52] mt-0.5">
            Business profile, tax configuration, and master dropdown options
          </p>
        </div>
        {activeSection !== "general" && activeSection !== "orderStatuses" && (
          <button
            type="button"
            onClick={() =>
              openMasterModal({
                masterKey: activeSection as MasterKey,
              })
            }
            className="h-9 inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-xs font-bold shadow-xs self-start sm:self-auto"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            Add {activeMeta.singular || "Entry"}
          </button>
        )}
      </div>

      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-white border border-[#e6dfe3] p-4 shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#76626b]">
            Editable Masters
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#6b1d3a] tabular-nums">
            7 Lists
          </div>
          <div className="text-xs text-[#76626b] mt-0.5">
            Synced with all dropdowns
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] p-4 shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#76626b]">
            Total Options
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1f161a] tabular-nums">
            {totalMasterOptions}
          </div>
          <div className="text-xs text-[#76626b] mt-0.5">
            Active items across masters
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] p-4 shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#76626b]">
            Default GST Rate
          </div>
          <div className="mt-1.5 text-2xl font-bold text-[#1f161a] tabular-nums">
            {Math.round((s.gstRate ?? 0.18) * 10000) / 100}%
          </div>
          <div className="text-xs text-[#76626b] mt-0.5">
            Ex-GST margin calculation
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#e6dfe3] p-4 shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#76626b]">
            Opening Cash Balance
          </div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatINR(s.openingCashBalance ?? 0)}
          </div>
          <div className="text-xs text-[#76626b] mt-0.5">
            Before first ledger entry
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Navigation */}
            <div className="lg:col-span-3 rounded-xl bg-white border border-[#e5e7eb] shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#f0ecee] bg-[#f8f9fb]">
                <div className="text-xs font-bold uppercase tracking-wider text-[#5d4a52]">
                  Settings & Directories
                </div>
              </div>

              <div className="p-2.5 space-y-3">
                <div>
                  <div className="px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a757f]">
                    Configuration
                  </div>
                  <div className="space-y-1">
                    {SECTIONS.filter((sec) => sec.group === "config").map((sec) => {
                      const active = activeSection === sec.key;
                      return (
                        <button
                          key={sec.key}
                          type="button"
                          onClick={() => switchSection(sec.key)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${active
                              ? "bg-[#fdf2f6] text-[#6b1d3a] border border-[#f2d6e0] font-semibold"
                              : "text-[#3f2c34] border border-transparent hover:bg-[#f8f9fb] font-medium"
                            }`}
                        >
                          {sectionIcon(sec.key, active)}
                          <span className="truncate">{sec.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                  <div className="border-t border-[#f0ecee] pt-3">
                    <div className="px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8a757f]">
                      Master Lists
                    </div>
                    <div className="space-y-0.5">
                      {SECTIONS.filter((sec) => sec.group === "masters").map((sec) => {
                        const count = countForSection(sec.key);
                        const active = activeSection === sec.key;
                        return (
                          <button
                            key={sec.key}
                            type="button"
                            onClick={() => switchSection(sec.key)}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${active
                                ? "bg-[#fdf2f6] text-[#6b1d3a] border border-[#f2d6e0] font-semibold"
                                : "text-[#3f2c34] border border-transparent hover:bg-[#f8f9fb] font-medium"
                              }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              {sectionIcon(sec.key, active)}
                              <span className="truncate">{sec.label}</span>
                            </span>
                            {count !== null && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold tabular-nums shrink-0 ${active
                                    ? "bg-white text-[#6b1d3a] border border-[#edd0dc]"
                                    : "bg-[#f8f9fb] text-[#5c4b53] border border-[#e5e7eb]"
                                  }`}
                              >
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Detail Panel */}
              <div className="lg:col-span-9">
                {activeSection === "general" ? (
                  <form
                    onSubmit={handleSaveGeneral}
                    noValidate
                    className="rounded-xl bg-white border border-[#e6dfe3] shadow-[0_1px_2px_rgba(31,22,26,0.04)] overflow-hidden"
                  >
                    <div className="px-5 py-4 border-b border-[#e6dfe3] bg-[#faf8f9] flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold text-[#1f161a]">
                          Business & Tax Configuration
                        </h2>
                        <p className="text-xs text-[#5d4a52] mt-0.5">
                          Core brand profile, contact details, and tax defaults
                        </p>
                      </div>
                      <button
                        type="submit"
                        disabled={savingGeneral}
                        className="h-9 px-4 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-sm font-bold disabled:opacity-60 shrink-0 shadow-xs"
                      >
                        {savingGeneral ? "Saving..." : "Save Changes"}
                      </button>
                    </div>

                    <div className="p-5 sm:p-6 space-y-6">
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#6b1d3a] pb-2 mb-4 border-b border-[#efe9ec]">
                          Brand & Contact Details
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <Input
                            label="Business Name *"
                            type="text"
                            value={businessName}
                            onChange={(e) => {
                              setBusinessName(e.target.value);
                              setGeneralErrors((p) => ({ ...p, businessName: undefined }));
                            }}
                            error={generalErrors.businessName}
                          />
                          <Input
                            label="Brand Tagline"
                            type="text"
                            value={tagline}
                            onChange={(e) => setTagline(e.target.value)}
                          />
                          <Input
                            label="Business Mobile (10 digits)"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            value={businessPhone}
                            onChange={(e) => {
                              setBusinessPhone(sanitizePhoneInput(e.target.value));
                              setGeneralErrors((p) => ({ ...p, businessPhone: undefined }));
                            }}
                            onBlur={() =>
                              setGeneralErrors((p) => ({
                                ...p,
                                businessPhone: validatePhone(businessPhone, false),
                              }))
                            }
                            placeholder="10-digit mobile number"
                            error={generalErrors.businessPhone}
                          />
                          <Input
                            label="Business Email"
                            type="email"
                            value={businessEmail}
                            onChange={(e) => {
                              setBusinessEmail(e.target.value);
                              setGeneralErrors((p) => ({ ...p, businessEmail: undefined }));
                            }}
                            onBlur={() =>
                              setGeneralErrors((p) => ({
                                ...p,
                                businessEmail: validateEmail(businessEmail, false),
                              }))
                            }
                            placeholder="contact@xiko.in"
                            error={generalErrors.businessEmail}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#6b1d3a] pb-2 mb-4 border-b border-[#efe9ec]">
                          Tax & Accounting Rules
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          <DatePicker
                            label="Report Start Date *"
                            value={reportStartDate}
                            onChange={(d) => {
                              setReportStartDate(d);
                              setGeneralErrors((p) => ({
                                ...p,
                                reportStartDate: undefined,
                              }));
                            }}
                            error={generalErrors.reportStartDate}
                          />
                          <Input
                            label="GST Rate *"
                            type="number"
                            min={0}
                            max={100}
                            step="0.1"
                            value={gstPercent}
                            onChange={(e) => {
                              setGstPercent(e.target.value);
                              setGeneralErrors((p) => ({ ...p, gstPercent: undefined }));
                            }}
                            rightAddon="%"
                            hint="Applied when computing ex-GST product margins and delivered profit"
                            className="font-mono"
                            error={generalErrors.gstPercent}
                          />
                          <Input
                            label="Opening Cash Balance"
                            type="number"
                            step="0.01"
                            value={openingCashBalance}
                            onChange={(e) => setOpeningCashBalance(e.target.value)}
                            leftAddon="₹"
                            hint="Starting cash and bank balance before the first ledger entry"
                            className="font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </form>
                ) : activeSection === "orderStatuses" ? (
                  <DataTable
                    data={statusRows}
                    columns={statusColumns}
                    rowKey={(r) => String(r.id)}
                    defaultPageSize={10}
                    toolbar={
                      <div>
                        <h2 className="text-base font-bold text-[#1f161a]">
                          Order Workflow Statuses
                        </h2>
                        <p className="text-xs text-[#5d4a52] mt-0.5">
                          Fixed workflow stages used by stock reservation and profit calculations
                        </p>
                      </div>
                    }
                  />
                ) : (
                  <DataTable
                    key={activeSection}
                    data={masterRows}
                    columns={masterColumns}
                    rowKey={(r) => `${r.name} - ${r.idx}`}
                    defaultPageSize={10}
                    emptyMessage={`No entries in ${activeMeta.label} yet.`}
                    toolbar={
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h2 className="text-base font-bold text-[#1f161a]">
                            {activeMeta.label} Master
                          </h2>
                          <p className="text-xs text-[#5d4a52] mt-0.5">
                            Add, rename, or remove options used across {activeMeta.moduleTag}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="w-full sm:w-64">
                            <Input
                              inputSize="sm"
                              type="text"
                              value={masterSearch}
                              onChange={(e) => setMasterSearch(e.target.value)}
                              placeholder={`Search ${activeMeta.label.toLowerCase()}...`}
                              leftAddon={<SearchIcon className="w-3.5 h-3.5" />}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openMasterModal({
                                masterKey: activeSection as MasterKey,
                              })
                            }
                            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-xs font-bold shrink-0 shadow-xs"
                          >
                            <PlusIcon className="w-3.5 h-3.5" />
                            Add {activeMeta.singular || "Entry"}
                          </button>
                        </div>
                      </div>
                    }
                  />
                )}
              </div>
            </div>

            <ConfirmDialog
              open={Boolean(deleteTarget)}
              title="Remove Master Entry"
              message={`Remove "${deleteTarget?.label}" from ${activeMeta.label}? Existing historical records will not be altered.`}
              confirmLabel="Remove"
              loading={busy}
              onConfirm={handleConfirmDelete}
              onCancel={() => setDeleteTarget(null)}
            />
          </div>
          );
  }
