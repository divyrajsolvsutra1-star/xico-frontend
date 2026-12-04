"use client";

import React, { useMemo, useState } from "react";
import { useXico } from "@/context/XicoContext";
import { DownloadIcon } from "@/components/Icons";
import { DataTable, type DataTableColumn } from "@/components/ui/DataTable";
import { Select } from "@/components/ui/Select";
import {
  exportToCsv,
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  formatPercent,
} from "@/lib/format";
import type { DailyReportRow, DashboardData } from "@/types/xico";

type MonthlyRow = DashboardData["monthWiseSummary"][number];

export default function ReportsPage() {
  const { data, todayDate } = useXico();
  const [activeTab, setActiveTab] = useState<"daily" | "monthly">("daily");
  const [monthFilter, setMonthFilter] = useState("All");
  const [activeOnly, setActiveOnly] = useState(true);

  const dailyReport = useMemo(
    () => data?.dailyReport || [],
    [data?.dailyReport],
  );
  const monthWiseSummary = useMemo(
    () => data?.dashboard.monthWiseSummary || [],
    [data?.dashboard.monthWiseSummary],
  );
  const settings = data?.settings;

  const availableMonths = useMemo(() => {
    const set = new Set(dailyReport.map((r) => r.date.slice(0, 7)));
    return Array.from(set);
  }, [dailyReport]);

  const filteredDaily = useMemo(() => {
    return dailyReport.filter((row) => {
      if (monthFilter !== "All" && !row.date.startsWith(monthFilter)) {
        return false;
      }
      if (activeOnly) {
        const hasActivity =
          row.orders > 0 ||
          row.deliveredThatDay > 0 ||
          row.rtoThatDay > 0 ||
          row.cancelled > 0 ||
          row.cashIn > 0 ||
          row.cashOut > 0 ||
          row.isToday;
        if (!hasActivity) return false;
      }
      return true;
    });
  }, [dailyReport, monthFilter, activeOnly]);

  if (!data) return null;

  const dailyTotals = filteredDaily.reduce(
    (acc, r) => ({
      orders: acc.orders + r.orders,
      units: acc.units + r.units,
      orderValue: acc.orderValue + r.orderValue,
      prepaidOrders: acc.prepaidOrders + r.prepaidOrders,
      codOrders: acc.codOrders + r.codOrders,
      deliveredThatDay: acc.deliveredThatDay + r.deliveredThatDay,
      rtoThatDay: acc.rtoThatDay + r.rtoThatDay,
      cancelled: acc.cancelled + r.cancelled,
      cashIn: acc.cashIn + r.cashIn,
      cashOut: acc.cashOut + r.cashOut,
      netCash: acc.netCash + r.netCash,
    }),
    {
      orders: 0,
      units: 0,
      orderValue: 0,
      prepaidOrders: 0,
      codOrders: 0,
      deliveredThatDay: 0,
      rtoThatDay: 0,
      cancelled: 0,
      cashIn: 0,
      cashOut: 0,
      netCash: 0,
    },
  );

  const handleExport = () => {
    if (activeTab === "daily") {
      exportToCsv(
        `xico-daily-report-${todayDate}.csv`,
        [
          "Date",
          "Day",
          "Orders",
          "Units",
          "Order Value",
          "Prepaid",
          "COD",
          "Delivered",
          "RTO",
          "Cancelled",
          "Cash IN",
          "Cash OUT",
          "Net Cash",
        ],
        filteredDaily.map((r) => [
          r.date,
          r.day,
          r.orders,
          r.units,
          r.orderValue,
          r.prepaidOrders,
          r.codOrders,
          r.deliveredThatDay,
          r.rtoThatDay,
          r.cancelled,
          r.cashIn,
          r.cashOut,
          r.netCash,
        ]),
      );
    } else {
      exportToCsv(
        `xico-monthly-summary-${todayDate}.csv`,
        [
          "Month",
          "Orders",
          "Units",
          "Order Value",
          "Delivered",
          "RTO",
          "RTO %",
          "Cash IN",
          "Cash OUT",
          "Net Cash",
        ],
        monthWiseSummary.map((m) => [
          m.month,
          m.orders,
          m.units,
          m.orderValue,
          m.delivered,
          m.rto,
          (m.rtoPercent * 100).toFixed(1) + "%",
          m.cashIn,
          m.cashOut,
          m.netCash,
        ]),
      );
    }
  };

  const dailyColumns: DataTableColumn<DailyReportRow>[] = [
    {
      key: "date",
      header: "Date",
      sortable: true,
      sortValue: (r) => r.date,
      render: (r) => (
        <span className="whitespace-nowrap font-mono font-bold">
          {formatDisplayDate(r.date)}{" "}
          {r.isToday && (
            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#6b1d3a] text-white text-xs font-sans">
              Today
            </span>
          )}
        </span>
      ),
    },
    {
      key: "day",
      header: "Day",
      render: (r) => <span className="text-[#5d4a52]">{r.day}</span>,
    },
    {
      key: "orders",
      header: "Orders",
      align: "right",
      sortable: true,
      sortValue: (r) => r.orders,
      render: (r) => <span className="font-mono font-bold">{r.orders}</span>,
    },
    {
      key: "units",
      header: "Units",
      align: "right",
      render: (r) => <span className="font-mono">{r.units}</span>,
    },
    {
      key: "orderValue",
      header: "Order Value",
      align: "right",
      sortable: true,
      sortValue: (r) => r.orderValue,
      render: (r) => <span className="font-mono font-bold">{formatINR(r.orderValue)}</span>,
    },
    {
      key: "prepaid",
      header: "Prepaid",
      align: "right",
      render: (r) => <span className="font-mono">{r.prepaidOrders}</span>,
    },
    {
      key: "cod",
      header: "COD",
      align: "right",
      render: (r) => <span className="font-mono">{r.codOrders}</span>,
    },
    {
      key: "delivered",
      header: "Deliv",
      align: "right",
      render: (r) => <span className="font-mono text-emerald-700">{r.deliveredThatDay}</span>,
    },
    {
      key: "rto",
      header: "RTO",
      align: "right",
      render: (r) => <span className="font-mono text-rose-700">{r.rtoThatDay}</span>,
    },
    {
      key: "cancelled",
      header: "Canc.",
      align: "right",
      render: (r) => <span className="font-mono text-[#76626b]">{r.cancelled}</span>,
    },
    {
      key: "cashIn",
      header: "Cash In",
      align: "right",
      sortable: true,
      sortValue: (r) => r.cashIn,
      render: (r) => (
        <span className="font-mono font-bold text-emerald-700">
          {r.cashIn > 0 ? formatINR(r.cashIn) : "0"}
        </span>
      ),
    },
    {
      key: "cashOut",
      header: "Cash Out",
      align: "right",
      sortable: true,
      sortValue: (r) => r.cashOut,
      render: (r) => (
        <span className="font-mono font-bold text-rose-700">
          {r.cashOut > 0 ? formatINR(r.cashOut) : "0"}
        </span>
      ),
    },
    {
      key: "netCash",
      header: "Net Cash",
      align: "right",
      sortable: true,
      sortValue: (r) => r.netCash,
      render: (r) => (
        <span
          className={`font-mono font-bold ${r.netCash > 0
            ? "text-emerald-700"
            : r.netCash < 0
              ? "text-rose-700"
              : "text-[#5d4a52]"
            }`}
        >
          {formatINR(r.netCash)}
        </span>
      ),
    },
  ];

  const monthlyColumns: DataTableColumn<MonthlyRow>[] = [
    {
      key: "month",
      header: "Month",
      render: (m) => (
        <span className="font-bold">
          {formatMonthLabel(m.month)}{" "}
          <span className="text-xs font-mono font-normal text-[#76626b]">
            ({m.month})
          </span>
        </span>
      ),
    },
    {
      key: "orders",
      header: "Orders",
      align: "right",
      render: (m) => <span className="font-mono">{m.orders}</span>,
    },
    {
      key: "units",
      header: "Units",
      align: "right",
      render: (m) => <span className="font-mono">{m.units}</span>,
    },
    {
      key: "orderValue",
      header: "Order Value",
      align: "right",
      render: (m) => <span className="font-mono font-bold">{formatINR(m.orderValue)}</span>,
    },
    {
      key: "delivered",
      header: "Deliv",
      align: "right",
      render: (m) => <span className="font-mono">{m.delivered}</span>,
    },
    {
      key: "rto",
      header: "RTO",
      align: "right",
      render: (m) => <span className="font-mono">{m.rto}</span>,
    },
    {
      key: "rtoPercent",
      header: "RTO %",
      align: "right",
      render: (m) => <span className="font-mono">{formatPercent(m.rtoPercent)}</span>,
    },
    {
      key: "cashIn",
      header: "Cash In",
      align: "right",
      render: (m) => (
        <span className="font-mono font-bold text-emerald-700">
          {formatINR(m.cashIn)}
        </span>
      ),
    },
    {
      key: "cashOut",
      header: "Cash Out",
      align: "right",
      render: (m) => (
        <span className="font-mono font-bold text-rose-700">
          {formatINR(m.cashOut)}
        </span>
      ),
    },
    {
      key: "netCash",
      header: "Net Cash",
      align: "right",
      render: (m) => (
        <span
          className={`font-mono font-bold ${m.netCash >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
        >
          {formatINR(m.netCash)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h1 className="text-2xl font-bold text-[#1f161a]">
            Daily & Monthly Reports
          </h1>
          <p className="text-sm text-[#5d4a52]">
            365-day daily breakdown from {formatDisplayDate(settings?.reportStartDate)} and 12-month summary
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#dcd3d7] bg-white hover:bg-[#f5eff2] text-xs font-bold text-[#4c3740] self-start sm:self-auto"
        >
          <DownloadIcon className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#eff0f3] border border-[#e5e7eb]">
          <button
            type="button"
            onClick={() => setActiveTab("daily")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === "daily"
                ? "bg-white text-[#6b1d3a] shadow-xs"
                : "text-[#5c4b53] hover:text-[#1f161a]"
              }`}
          >
            Daily Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("monthly")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === "monthly"
                ? "bg-white text-[#6b1d3a] shadow-xs"
                : "text-[#5c4b53] hover:text-[#1f161a]"
              }`}
          >
            Monthly Summary (12 Months)
          </button>
        </div>

        {activeTab === "daily" ? (
          <DataTable
            key={`daily-${monthFilter}-${activeOnly}`}
            data={filteredDaily}
            columns={dailyColumns}
            rowKey={(r) => r.date}
            defaultPageSize={25}
            rowClassName={(r) =>
              r.isToday ? "bg-[#fbf6ee] ring-1 ring-inset ring-[#c89b3c]" : ""
            }
            toolbar={
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-56">
                  <Select
                    size="sm"
                    value={monthFilter}
                    onChange={setMonthFilter}
                    options={[
                      { value: "All", label: "All 12 Months (365 Days)" },
                      ...availableMonths.map((m) => ({
                        value: m,
                        label: `${formatMonthLabel(m)} (${m})`,
                      })),
                    ]}
                  />
                </div>

                <label className="h-8 inline-flex items-center gap-2 px-3 rounded-lg border border-[#dcd3d7] bg-white text-xs font-bold text-[#4c3740] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeOnly}
                    onChange={(e) => setActiveOnly(e.target.checked)}
                    className="accent-[#6b1d3a]"
                  />
                  Active Days + Today Only ({filteredDaily.length})
                </label>
              </div>
            }
            footer={
              <tr>
                <td className="px-3.5 py-2.5 text-[#6b1d3a]" colSpan={2}>
                  Total ({filteredDaily.length} days)
                </td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.orders}</td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.units}</td>
                <td className="px-3.5 py-2.5 text-right font-mono">
                  {formatINR(dailyTotals.orderValue)}
                </td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.prepaidOrders}</td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.codOrders}</td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.deliveredThatDay}</td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.rtoThatDay}</td>
                <td className="px-3.5 py-2.5 text-right font-mono">{dailyTotals.cancelled}</td>
                <td className="px-3.5 py-2.5 text-right font-mono text-emerald-700">
                  {formatINR(dailyTotals.cashIn)}
                </td>
                <td className="px-3.5 py-2.5 text-right font-mono text-rose-700">
                  {formatINR(dailyTotals.cashOut)}
                </td>
                <td className="px-3.5 py-2.5 text-right font-mono text-[#6b1d3a]">
                  {formatINR(dailyTotals.netCash)}
                </td>
              </tr>
            }
          />
        ) : (
          <DataTable
            data={monthWiseSummary}
            columns={monthlyColumns}
            rowKey={(m) => m.month}
            defaultPageSize={12}
            pageSizeOptions={[12, 24]}
            footer={
              <tr>
                <td className="px-4 py-3 text-[#6b1d3a]">Total (12 Months)</td>
                <td className="px-4 py-3 text-right font-mono">
                  {monthWiseSummary.reduce((s, m) => s + m.orders, 0)}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {monthWiseSummary.reduce((s, m) => s + m.units, 0)}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {formatINR(
                    monthWiseSummary.reduce((s, m) => s + m.orderValue, 0),
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {monthWiseSummary.reduce((s, m) => s + m.delivered, 0)}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {monthWiseSummary.reduce((s, m) => s + m.rto, 0)}
                </td>
                <td className="px-4 py-3 text-right font-mono">
                  {(() => {
                    const deliv = monthWiseSummary.reduce(
                      (s, m) => s + m.delivered,
                      0,
                    );
                    const rto = monthWiseSummary.reduce((s, m) => s + m.rto, 0);
                    return formatPercent(
                      deliv + rto > 0 ? rto / (deliv + rto) : 0,
                    );
                  })()}
                </td>
                <td className="px-4 py-3 text-right font-mono text-emerald-700">
                  {formatINR(
                    monthWiseSummary.reduce((s, m) => s + m.cashIn, 0),
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-rose-700">
                  {formatINR(
                    monthWiseSummary.reduce((s, m) => s + m.cashOut, 0),
                  )}
                </td>
                <td className="px-4 py-3 text-right font-mono text-[#6b1d3a]">
                  {formatINR(
                    monthWiseSummary.reduce((s, m) => s + m.netCash, 0),
                  )}
                </td>
              </tr>
            }
          />
        )}
      </div>
      );
  }
