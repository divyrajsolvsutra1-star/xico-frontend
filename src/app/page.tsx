"use client";

import React from "react";
import Link from "next/link";
import { useXico } from "@/context/XicoContext";
import { OrderStatusBadge, StockStatusBadge } from "@/components/Badges";
import { AlertIcon } from "@/components/Icons";
import {
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  formatNumber,
  formatPercent,
} from "@/lib/format";

function MetricCard({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "burgundy" | "gold" | "emerald" | "rose";
}) {
  const cardTone: Record<string, string> = {
    default: "bg-white border-[#e5e7eb]",
    burgundy: "bg-[#fdf6f8] border-[#ecd5de]",
    gold: "bg-[#fdfaf3] border-[#ede3c8]",
    emerald: "bg-white border-[#e5e7eb]",
    rose: "bg-white border-[#e5e7eb]",
  };

  const labelTone: Record<string, string> = {
    default: "text-[#6b5a62]",
    burgundy: "text-[#6b1d3a]",
    gold: "text-[#8a5d0e]",
    emerald: "text-[#6b5a62]",
    rose: "text-[#6b5a62]",
  };

  const valTone: Record<string, string> = {
    default: "text-[#1f161a]",
    burgundy: "text-[#6b1d3a]",
    gold: "text-[#6b1d3a]",
    emerald: "text-emerald-700",
    rose: "text-rose-700",
  };

  return (
    <div
      className={`rounded-xl border px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] ${cardTone[tone]}`}
    >
      <div className={`text-xs font-bold uppercase tracking-wide ${labelTone[tone]}`}>
        {label}
      </div>
      <div className={`mt-1 text-2xl font-bold font-mono tabular-nums ${valTone[tone]}`}>
        {value}
      </div>
      {sub && (
          <div className="mt-0.5 text-xs text-[#76626b]">
            {sub}
          </div>
      )}
        </div>
      );
}

      export default function DashboardPage() {
  const {data, todayDate, setTodayDate} = useXico();
      if (!data) return null;

      const {dashboard, settings, orders, cashTransactions} = data;
      const {today, overall, cashAndStock} = dashboard;

      const latestActivityDate = [
    ...orders.map((o) => o.orderDate),
    ...cashTransactions.map((c) => c.date),
    ...data.stockMovements.map((movement) => movement.date),
      ]
      .filter(Boolean)
      .sort()
      .pop();

      const activeMonths = dashboard.monthWiseSummary.slice(0, 6);
      const maxMonthCash = Math.max(
      1,
    ...activeMonths.flatMap((m) => [m.cashIn, m.cashOut]),
      );

      const nonZeroOutCategories = dashboard.cashCategoryBreakdown
    .filter((c) => c.cashOut > 0)
    .sort((a, b) => b.cashOut - a.cashOut);

      const totalsMonth = dashboard.monthWiseSummary.reduce(
    (acc, m) => ({
        orders: acc.orders + m.orders,
      units: acc.units + m.units,
      orderValue: acc.orderValue + m.orderValue,
      delivered: acc.delivered + m.delivered,
      rto: acc.rto + m.rto,
      cashIn: acc.cashIn + m.cashIn,
      cashOut: acc.cashOut + m.cashOut,
      netCash: acc.netCash + m.netCash,
    }),
      {
        orders: 0,
      units: 0,
      orderValue: 0,
      delivered: 0,
      rto: 0,
      cashIn: 0,
      cashOut: 0,
      netCash: 0,
    },
      );
      const totalClosedMonth = totalsMonth.delivered + totalsMonth.rto;

      return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h1 className="text-2xl font-bold text-[#1f161a]">Dashboard</h1>
            <p className="text-sm text-[#5d4a52]">
              {settings.businessName || "Xiko"} summary for orders, inventory, and cash flow
            </p>
          </div>

          <div className="flex items-center gap-2">
            {latestActivityDate && todayDate !== latestActivityDate && (
              <button
                type="button"
                onClick={() => setTodayDate(latestActivityDate)}
                className="px-3 py-1.5 rounded-lg border border-[#dcd3d7] bg-white hover:bg-[#f5eff2] text-xs font-semibold text-[#4c3740]"
              >
                Latest Activity ({formatDisplayDate(latestActivityDate)})
              </button>
            )}
            <span className="px-3 py-1.5 rounded-lg bg-white border border-[#e6dfe3] text-xs font-medium text-[#5d4a52]">
              Active Date: <strong className="text-[#1f161a]">{formatDisplayDate(todayDate)}</strong>
            </span>
          </div>
        </div>

        {/* Action Alerts */}
        {(overall.overdueOrdersCount > 0 || cashAndStock.lowOrOutOfStockCount > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {overall.overdueOrdersCount > 0 && (
              <Link
                href="/orders"
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 hover:bg-rose-100/70 transition-colors"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <AlertIcon className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    <strong>{overall.overdueOrdersCount}</strong> pending order(s) open for 5+ days
                  </span>
                </div>
                <span className="text-xs font-bold text-rose-700">View Orders →</span>
              </Link>
            )}
            {cashAndStock.lowOrOutOfStockCount > 0 && (
              <Link
                href="/stock"
                className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100/70 transition-colors"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <AlertIcon className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>{cashAndStock.lowOrOutOfStockCount}</strong> product(s) low or out of stock
                  </span>
                </div>
                <span className="text-xs font-bold text-amber-800">Manage Inventory →</span>
              </Link>
            )}
          </div>
        )}

        {/* 1. Today */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b1d3a]">
            Today ({formatDisplayDate(todayDate)})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <MetricCard label="Orders Today" value={formatNumber(today.orders)} tone="burgundy" />
            <MetricCard label="Order Value" value={formatINR(today.orderValue)} />
            <MetricCard label="Delivered Today" value={formatNumber(today.delivered)} />
            <MetricCard label="Cash In" value={formatINR(today.cashIn)} tone="emerald" />
            <MetricCard label="Cash Out" value={formatINR(today.cashOut)} tone="rose" />
          </div>
        </section>

        {/* 2. Orders Overview */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b1d3a]">
            Orders Overview
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <MetricCard label="Total Orders" value={formatNumber(overall.totalOrders)} />
            <MetricCard
              label="Order Value (Excl. Canc.)"
              value={formatINR(overall.orderValueExclCancelled)}
              tone="gold"
            />
            <MetricCard label="Delivered" value={formatNumber(overall.delivered)} tone="emerald" />
            <MetricCard label="Pending (New/Conf/Ship)" value={formatNumber(overall.pending)} />
            <MetricCard label="RTO Orders" value={formatNumber(overall.rto)} tone="rose" />
            <MetricCard label="RTO Rate (Closed)" value={formatPercent(overall.rtoPercent)} />
            <MetricCard label="Avg. Order Value" value={formatINR(overall.avgOrderValue)} />
            <MetricCard label="Units Sold" value={formatNumber(overall.unitsSold)} />
            <MetricCard
              label="Net Profit (Deliv − RTO)"
              value={formatINR(overall.profit)}
              tone={overall.profit >= 0 ? "emerald" : "rose"}
            />
            <MetricCard label="COD Pending" value={formatINR(overall.codAmountPending)} />
          </div>
        </section>

        {/* 3. Cash & Inventory */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#6b1d3a]">
            Cash & Inventory
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <MetricCard label="Total Cash In" value={formatINR(cashAndStock.totalCashIn)} tone="emerald" />
            <MetricCard label="Total Cash Out" value={formatINR(cashAndStock.totalCashOut)} tone="rose" />
            <MetricCard
              label="Cash Balance"
              value={formatINR(cashAndStock.cashBalance)}
              sub={`Opening: ${formatINR(cashAndStock.openingCashBalance)}`}
              tone="burgundy"
            />
            <MetricCard label="Stock Value (Cost)" value={formatINR(cashAndStock.stockValueAtCost)} tone="gold" />
            <MetricCard
              label="Low / Out of Stock"
              value={formatNumber(cashAndStock.lowOrOutOfStockCount)}
              tone={cashAndStock.lowOrOutOfStockCount > 0 ? "rose" : "emerald"}
            />
          </div>
        </section>

        {/* 4. Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <div className="lg:col-span-2 rounded-xl bg-white border border-[#e6dfe3] p-4 shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-bold text-[#1f161a]">Monthly Cash Flow</h3>
                <p className="text-xs text-[#5d4a52]">Cash in vs cash out (first 6 months)</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold text-[#4c3740]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> Cash In
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#6b1d3a]" /> Cash Out
                </span>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-3 items-end h-40 pt-3 border-b border-[#efe9ec]">
              {activeMonths.map((m) => {
                const inH = Math.max(4, Math.round((m.cashIn / maxMonthCash) * 100));
                const outH = Math.max(4, Math.round((m.cashOut / maxMonthCash) * 100));
                return (
                  <div key={m.month} className="flex flex-col items-center h-full justify-end gap-1.5">
                    <div className="w-full flex items-end justify-center gap-1.5 h-28">
                      <div
                        className="w-4 sm:w-5 rounded-t bg-emerald-600"
                        style={{ height: `${m.cashIn > 0 ? inH : 3}%` }}
                        title={`Cash In: ${formatINR(m.cashIn)}`}
                      />
                      <div
                        className="w-4 sm:w-5 rounded-t bg-[#6b1d3a]"
                        style={{ height: `${m.cashOut > 0 ? outH : 3}%` }}
                        title={`Cash Out: ${formatINR(m.cashOut)}`}
                      />
                    </div>
                    <div className="text-xs font-bold text-[#5d4a52] pb-1.5">
                      {formatMonthLabel(m.month)}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2.5 grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-xs">
              {activeMonths.map((m) => (
                <div key={m.month}>
                  <div className="font-mono font-bold text-emerald-700">{formatINR(m.cashIn)}</div>
                  <div className="font-mono text-rose-700">{formatINR(m.cashOut)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#e6dfe3] p-4 shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
            <h3 className="text-base font-bold text-[#1f161a]">Expense Breakdown</h3>
            <p className="text-xs text-[#5d4a52] mb-3">
              Total Out: <strong className="font-mono text-[#1f161a]">{formatINR(cashAndStock.totalCashOut)}</strong>
            </p>

            {nonZeroOutCategories.length === 0 ? (
              <div className="text-sm text-[#76626b] py-8 text-center">
                No expense records yet
              </div>
            ) : (
              <div className="space-y-2.5">
                {nonZeroOutCategories.map((cat) => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1f161a] truncate pr-2">
                        {cat.category}
                      </span>
                      <span className="font-mono font-bold text-[#6b1d3a] shrink-0">
                        {formatINR(cat.cashOut)} ({formatPercent(cat.percentOfTotalOut)})
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#f5eff2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#6b1d3a]"
                        style={{
                          width: `${Math.min(100, Math.max(4, cat.percentOfTotalOut * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 5. Order Status, Lead Source, Telecaller */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-4 rounded-xl bg-white border border-[#e6dfe3] overflow-hidden shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
            <div className="px-4 py-3 border-b border-[#e6dfe3] bg-[#faf8f9] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1f161a]">Order Status</h3>
              <Link href="/orders" className="text-xs font-bold text-[#6b1d3a] hover:underline">
                View All
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#f5eff2] text-[#4c3740] border-b border-[#e6dfe3] text-xs uppercase">
                  <tr>
                    <th className="text-left px-3.5 py-2 font-bold">Status</th>
                    <th className="text-right px-3 py-2 font-bold">Orders</th>
                    <th className="text-right px-3.5 py-2 font-bold">Value (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9ec]">
                  {dashboard.orderStatusBreakdown.map((row) => (
                    <tr key={row.status} className="hover:bg-[#faf7f8]">
                      <td className="px-3.5 py-2">
                        <OrderStatusBadge status={row.status} />
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{row.orders}</td>
                      <td className="px-3.5 py-2 text-right font-mono font-bold">
                        {formatINR(row.orderValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#fbf6ee] border-t border-[#e7d7b4] font-bold">
                  <tr>
                    <td className="px-3.5 py-2 text-[#6b1d3a]">Total</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {dashboard.orderStatusBreakdown.reduce((s, r) => s + r.orders, 0)}
                    </td>
                    <td className="px-3.5 py-2 text-right font-mono">
                      {formatINR(
                        dashboard.orderStatusBreakdown.reduce((s, r) => s + r.orderValue, 0),
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-white border border-[#e6dfe3] overflow-hidden shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
            <div className="px-4 py-3 border-b border-[#e6dfe3] bg-[#faf8f9]">
              <h3 className="text-sm font-bold text-[#1f161a]">Lead Sources</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#f5eff2] text-[#4c3740] border-b border-[#e6dfe3] text-xs uppercase">
                  <tr>
                    <th className="text-left px-3.5 py-2 font-bold">Source</th>
                    <th className="text-right px-2.5 py-2 font-bold">Orders</th>
                    <th className="text-right px-2.5 py-2 font-bold">Value</th>
                    <th className="text-right px-2.5 py-2 font-bold">Deliv</th>
                    <th className="text-right px-2.5 py-2 font-bold">RTO</th>
                    <th className="text-right px-3.5 py-2 font-bold">RTO %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9ec]">
                  {dashboard.leadSourceBreakdown.map((row) => (
                    <tr key={row.leadSource} className="hover:bg-[#faf7f8]">
                      <td className="px-3.5 py-2 font-medium">{row.leadSource}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{row.orders}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(row.orderValue)}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{row.delivered}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{row.rto}</td>
                      <td className="px-3.5 py-2 text-right font-mono">{formatPercent(row.rtoPercent)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#fbf6ee] border-t border-[#e7d7b4] font-bold">
                  <tr>
                    <td className="px-3.5 py-2 text-[#6b1d3a]">Total</td>
                    <td className="px-2.5 py-2 text-right font-mono">{overall.totalOrders}</td>
                    <td className="px-2.5 py-2 text-right font-mono">
                      {formatINR(overall.orderValueExclCancelled)}
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono">{overall.delivered}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{overall.rto}</td>
                    <td className="px-3.5 py-2 text-right font-mono">
                      {formatPercent(overall.rtoPercent)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-xl bg-white border border-[#e6dfe3] overflow-hidden shadow-[0_1px_2px_rgba(31,22,26,0.04)] flex flex-col">
            <div className="px-4 py-3 border-b border-[#e6dfe3] bg-[#faf8f9]">
              <h3 className="text-sm font-bold text-[#1f161a]">Telecallers</h3>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-sm">
                <thead className="bg-[#f5eff2] text-[#4c3740] border-b border-[#e6dfe3] text-xs uppercase">
                  <tr>
                    <th className="text-left px-3.5 py-2 font-bold">Name</th>
                    <th className="text-right px-2.5 py-2 font-bold">Orders</th>
                    <th className="text-right px-2.5 py-2 font-bold">Value</th>
                    <th className="text-right px-3.5 py-2 font-bold">Deliv</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9ec]">
                  {dashboard.telecallerBreakdown.map((row) => (
                    <tr key={row.telecaller} className="hover:bg-[#faf7f8]">
                      <td className="px-3.5 py-2 font-medium">{row.telecaller}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{row.orders}</td>
                      <td className="px-2.5 py-2 text-right font-mono">{formatINR(row.orderValue)}</td>
                      <td className="px-3.5 py-2 text-right font-mono">{row.delivered}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 6. Inventory Status + Category Cash */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#e6dfe3] overflow-hidden shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
            <div className="px-4 py-3 border-b border-[#e6dfe3] bg-[#faf8f9] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1f161a]">Inventory Status</h3>
              <Link href="/stock" className="text-xs font-bold text-[#6b1d3a] hover:underline">
                Manage
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#f5eff2] text-[#4c3740] border-b border-[#e6dfe3] text-xs uppercase">
                  <tr>
                    <th className="text-left px-3.5 py-2 font-bold">Product</th>
                    <th className="text-right px-3 py-2 font-bold">Stock</th>
                    <th className="text-right px-3 py-2 font-bold">Avail</th>
                    <th className="text-right px-3.5 py-2 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9ec]">
                  {dashboard.stockStatusList.map((p) => (
                    <tr key={p._id} className="hover:bg-[#faf7f8]">
                      <td className="px-3.5 py-2 font-medium">
                        <span className="font-mono text-xs text-[#76626b] mr-1.5">
                          {p.code}
                        </span>
                        {p.name}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold">
                        {p.currentStock}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold">
                        {p.availableToSell}
                      </td>
                      <td className="px-3.5 py-2 text-right">
                        <StockStatusBadge status={p.stockStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-[#e6dfe3] overflow-hidden shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
            <div className="px-4 py-3 border-b border-[#e6dfe3] bg-[#faf8f9] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1f161a]">Cash by Category</h3>
              <Link href="/cash" className="text-xs font-bold text-[#6b1d3a] hover:underline">
                View Register
              </Link>
            </div>
            <div className="overflow-x-auto max-h-[340px]">
              <table className="w-full text-sm">
                <thead className="bg-[#f5eff2] text-[#4c3740] border-b border-[#e6dfe3] text-xs uppercase sticky top-0">
                  <tr>
                    <th className="text-left px-3.5 py-2 font-bold">Category</th>
                    <th className="text-right px-3 py-2 font-bold">Cash In (₹)</th>
                    <th className="text-right px-3 py-2 font-bold">Cash Out (₹)</th>
                    <th className="text-right px-3.5 py-2 font-bold">% of Out</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9ec]">
                  {dashboard.cashCategoryBreakdown.map((c) => (
                    <tr key={c.category} className="hover:bg-[#faf7f8]">
                      <td className="px-3.5 py-2 font-medium">{c.category}</td>
                      <td className="px-3 py-2 text-right font-mono text-emerald-700 font-bold">
                        {c.cashIn > 0 ? formatINR(c.cashIn) : "0"}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-rose-700 font-bold">
                        {c.cashOut > 0 ? formatINR(c.cashOut) : "0"}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono text-[#5d4a52]">
                        {formatPercent(c.percentOfTotalOut)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-[#fbf6ee] border-t border-[#e7d7b4] font-bold sticky bottom-0">
                  <tr>
                    <td className="px-3.5 py-2 text-[#6b1d3a]">Total</td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-700">
                      {formatINR(cashAndStock.totalCashIn)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-rose-700">
                      {formatINR(cashAndStock.totalCashOut)}
                    </td>
                    <td className="px-3.5 py-2 text-right font-mono">100.0%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>

        {/* 7. Monthly Summary */}
        <section className="rounded-xl bg-white border border-[#e6dfe3] overflow-hidden shadow-[0_1px_2px_rgba(31,22,26,0.04)]">
          <div className="px-4 py-3 border-b border-[#e6dfe3] bg-[#faf8f9] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#1f161a]">
              Monthly Summary (12 Months from {formatDisplayDate(settings.reportStartDate)})
            </h3>
            <Link href="/reports" className="text-xs font-bold text-[#6b1d3a] hover:underline">
              Daily Report
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#f5eff2] text-[#4c3740] border-b border-[#e6dfe3] text-xs uppercase">
                <tr>
                  <th className="text-left px-3.5 py-2 font-bold">Month</th>
                  <th className="text-right px-2.5 py-2 font-bold">Orders</th>
                  <th className="text-right px-2.5 py-2 font-bold">Units</th>
                  <th className="text-right px-2.5 py-2 font-bold">Order Value</th>
                  <th className="text-right px-2.5 py-2 font-bold">Deliv</th>
                  <th className="text-right px-2.5 py-2 font-bold">RTO</th>
                  <th className="text-right px-2.5 py-2 font-bold">RTO %</th>
                  <th className="text-right px-2.5 py-2 font-bold">Cash In</th>
                  <th className="text-right px-2.5 py-2 font-bold">Cash Out</th>
                  <th className="text-right px-3.5 py-2 font-bold">Net Cash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efe9ec]">
                {dashboard.monthWiseSummary.map((m) => (
                  <tr key={m.month} className="hover:bg-[#faf7f8]">
                    <td className="px-3.5 py-2 font-medium">
                      {formatMonthLabel(m.month)}{" "}
                      <span className="text-xs font-mono text-[#76626b]">
                        ({m.month})
                      </span>
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono">{m.orders}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{m.units}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatINR(m.orderValue)}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{m.delivered}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{m.rto}</td>
                    <td className="px-2.5 py-2 text-right font-mono">{formatPercent(m.rtoPercent)}</td>
                    <td className="px-2.5 py-2 text-right font-mono text-emerald-700 font-bold">
                      {formatINR(m.cashIn)}
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono text-rose-700 font-bold">
                      {formatINR(m.cashOut)}
                    </td>
                    <td
                      className={`px-3.5 py-2 text-right font-mono font-bold ${m.netCash >= 0 ? "text-emerald-700" : "text-rose-700"
                        }`}
                    >
                      {formatINR(m.netCash)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#fbf6ee] border-t border-[#e7d7b4] font-bold">
                <tr>
                  <td className="px-3.5 py-2 text-[#6b1d3a]">Total</td>
                  <td className="px-2.5 py-2 text-right font-mono">{totalsMonth.orders}</td>
                  <td className="px-2.5 py-2 text-right font-mono">{totalsMonth.units}</td>
                  <td className="px-2.5 py-2 text-right font-mono">
                    {formatINR(totalsMonth.orderValue)}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono">{totalsMonth.delivered}</td>
                  <td className="px-2.5 py-2 text-right font-mono">{totalsMonth.rto}</td>
                  <td className="px-2.5 py-2 text-right font-mono">
                    {formatPercent(totalClosedMonth > 0 ? totalsMonth.rto / totalClosedMonth : 0)}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono text-emerald-700">
                    {formatINR(totalsMonth.cashIn)}
                  </td>
                  <td className="px-2.5 py-2 text-right font-mono text-rose-700">
                    {formatINR(totalsMonth.cashOut)}
                  </td>
                  <td className="px-3.5 py-2 text-right font-mono text-[#6b1d3a]">
                    {formatINR(totalsMonth.netCash)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>
      );
}
