"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Toaster } from "react-hot-toast";
import { useXico } from "@/context/XicoContext";
import { formatINR } from "@/lib/format";
import { LoginScreen } from "./LoginScreen";
import { CashModal } from "./CashModal";
import { MasterEntryModal } from "./MasterEntryModal";
import {
  CashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  DashboardIcon,
  MenuIcon,
  OrdersIcon,
  PlusIcon,
  RefreshIcon,
  ReportsIcon,
  SettingsIcon,
  StockIcon,
} from "./Icons";
import { OrderModal } from "./OrderModal";
import { ProductModal } from "./ProductModal";
import { StockMovementModal } from "./StockMovementModal";

const NAV_GROUPS = [
  {
    title: "MAIN",
    items: [
      { href: "/", label: "Dashboard", icon: DashboardIcon },
      { href: "/orders", label: "Order Book", icon: OrdersIcon },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { href: "/stock", label: "Products & Stock", icon: StockIcon },
    ],
  },
  {
    title: "FINANCE",
    items: [
      { href: "/cash", label: "Cash Register", icon: CashIcon },
      { href: "/reports", label: "Reports", icon: ReportsIcon },
    ],
  },
  {
    title: "SETUP",
    items: [
      { href: "/settings", label: "Settings & Masters", icon: SettingsIcon },
    ],
  },
];

const BREADCRUMB_MAP: Record<string, { group: string; label: string }> = {
  "/": { group: "MAIN", label: "Dashboard" },
  "/orders": { group: "MAIN", label: "Order Book" },
  "/stock": { group: "OPERATIONS", label: "Products & Stock" },
  "/cash": { group: "FINANCE", label: "Cash Register" },
  "/reports": { group: "FINANCE", label: "Reports" },
  "/settings": { group: "SETUP", label: "Settings & Masters" },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    user,
    authLoading,
    logout,
    data,
    loading,
    refreshing,
    error,
    refreshData,
    openOrderModal,
    openCashModal,
    notify,
  } = useXico();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const settings = data?.settings;
  const dashboard = data?.dashboard;
  const pendingOrders = dashboard?.overall?.pending ?? 0;
  const lowStockCount = dashboard?.cashAndStock?.lowOrOutOfStockCount ?? 0;
  const cashBalance = dashboard?.cashAndStock?.cashBalance ?? 0;
  const stockValue = dashboard?.cashAndStock?.stockValueAtCost ?? 0;

  const crumb =
    BREADCRUMB_MAP[pathname || "/"] || { group: "MAIN", label: "Dashboard" };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fb]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#eadde2] border-t-[#6b1d3a]" />
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
      <div className="min-h-screen flex bg-[#f8f9fb] text-[#1f161a]">
        {/* Desktop Sidebar Collapse Toggle Handle */}
          {!sidebarHidden && (
        <button
          type="button"
          onClick={() => setSidebarHidden(true)}
          title="Hide sidebar"
          className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full bg-white border border-[#e5e7eb] text-[#5c4b53] hover:text-[#6b1d3a] shadow-sm fixed top-16 left-64 -translate-x-1/2 -translate-y-1/2 z-40 transition-all duration-200"
        >
          <ChevronLeftIcon className="w-3.5 h-3.5" />
      </button>
      )}

      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white text-[#1f161a] border-r border-[#e5e7eb] z-30 transition-transform duration-200 ${sidebarHidden ? "-translate-x-full" : "translate-x-0"
          }`}
      >
        {/* Brand */}
            <div className="h-16 px-5 flex items-center gap-3 border-b border-[#f0ecee]">
              <div className="w-9 h-9 rounded-xl bg-[#fdf2f6] border border-[#edd0dc] flex items-center justify-center text-[#6b1d3a] font-black text-base">
                {(settings?.businessName || "X").slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0">
                  <div className="text-base font-bold tracking-wide text-[#1f161a] truncate leading-tight">
                    {(settings?.businessName || "Xiko").toUpperCase()}
                  </div>
                    <div className="text-xs text-[#76626b] truncate">
                      {settings?.tagline || "Business Manager"}
                    </div>
                  </div>
                </div>

                  {/* Live Summary Strip */}
                  <div className="mx-3 mt-3 p-3 rounded-xl bg-[#f8f9fb] border border-[#e8e4e6] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-[#6b5a62]">Cash Balance</span>
                        <span className="font-bold text-emerald-700 tabular-nums">
                          {formatINR(cashBalance)}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-[#6b5a62]">Stock Value</span>
                        <span className="font-bold text-[#6b1d3a] tabular-nums">
                          {formatINR(stockValue)}
                        </span>
                    </div>
                  </div>

                  {/* Grouped Navigation */}
                  <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
                    {NAV_GROUPS.map((group) => (
                      <div key={group.title}>
                          <div className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-widest text-[#94858c]">
                            {group.title}
                          </div>
                          <div className="space-y-1">
                            {group.items.map((item) => {
                              const active =
                                item.href === "/"
                                  ? pathname === "/"
                                  : pathname?.startsWith(item.href);
                              const Icon = item.icon;
                              return (
                                <Link
                                  key={item.href}
                                  href={item.href}
                                  prefetch={true}
                                  className={`group flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all ${active
                                      ? "bg-[#fdf2f6] text-[#6b1d3a] border border-[#f2d6e0] font-semibold"
                                      : "text-[#4c3740] border border-transparent font-medium hover:bg-[#f8f9fb] hover:text-[#1f161a]"
                                    }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <Icon
                                      className={`w-4 h-4 ${active
                                          ? "text-[#6b1d3a]"
                                          : "text-[#8a757f] group-hover:text-[#4c3740]"
                                        }`}
                                    />
                                    <span>{item.label}</span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    {item.href === "/orders" && pendingOrders > 0 && (
                                        <span className="px-1.5 py-0.5 text-xs font-bold rounded-md bg-amber-50 text-amber-800 border border-amber-200 tabular-nums">
                                          {pendingOrders}
                                        </span>
                        )}
                                        {item.href === "/stock" && lowStockCount > 0 && (
                                            <span className="px-1.5 py-0.5 text-xs font-bold rounded-md bg-rose-50 text-rose-700 border border-rose-200 tabular-nums">
                                              {lowStockCount}
                                            </span>
                        )}
                                            {active && (
                          <ChevronRightIcon className="w-3.5 h-3.5 text-[#6b1d3a]/70" />
                                            )}
                                          </div>
                    </Link>
                                    );
                })}
                                  </div>
                                </div>
                              ))}
                          </nav>
                        </aside>

                        {/* Mobile Drawer */}
                        {mobileMenuOpen && (
                          <div
                            className="fixed inset-0 z-50 lg:hidden bg-black/30 backdrop-blur-[1px]"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <div
                              className="w-72 h-full bg-white text-[#1f161a] border-r border-[#e5e7eb] p-4 flex flex-col"
                              onClick={(e) => e.stopPropagation()}
                            >
                                <div className="flex items-center justify-between pb-3 border-b border-[#f0ecee]">
                                  <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-xl bg-[#fdf2f6] border border-[#edd0dc] flex items-center justify-center text-[#6b1d3a] font-black text-base">
                                        X
                                      </div>
                                      <div>
                                          <div className="text-base font-bold text-[#1f161a]">
                                            {(settings?.businessName || "Xiko").toUpperCase()}
                                          </div>
                                            <div className="text-xs text-[#76626b]">
                                              {settings?.tagline || "Business Manager"}
                                            </div>
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => setMobileMenuOpen(false)}
                                          className="p-1.5 rounded-lg text-[#76626b] hover:bg-[#f8f9fb]"
                                        >
                                          <CloseIcon className="w-4 h-4" />
                                        </button>
                                      </div>
                                      <nav className="flex-1 py-4 space-y-4 overflow-y-auto">
                                        {NAV_GROUPS.map((group) => (
                                          <div key={group.title}>
                                              <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-widest text-[#94858c]">
                                                {group.title}
                                              </div>
                                              <div className="space-y-1">
                                                {group.items.map((item) => {
                                                  const active =
                                                    item.href === "/"
                                                      ? pathname === "/"
                                                      : pathname?.startsWith(item.href);
                                                  const Icon = item.icon;
                                                  return (
                                                    <Link
                                                      key={item.href}
                                                      href={item.href}
                                                      onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${active
                                                          ? "bg-[#fdf2f6] text-[#6b1d3a] border border-[#f2d6e0] font-semibold"
                                                          : "text-[#4c3740] hover:bg-[#f8f9fb]"
                                                        }`}
                                                    >
                                                      <Icon
                                                        className={`w-4 h-4 ${active ? "text-[#6b1d3a]" : "text-[#8a757f]"
                                                          }`}
                          />
                                                        <span>{item.label}</span>
                                                    </Link>
                                                  );
                                                })}
                                              </div>
                                            </div>
              ))}
                                          </nav>
          </div>
                                  </div>
      )}

                                  {/* Main Content Area — full width */}
                                  <div
                                    className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${sidebarHidden ? "lg:pl-0" : "lg:pl-64"
                                      }`}
                                  >
                                    {/* Top Bar */}
                                      <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-[#e5e7eb] px-5 sm:px-6 flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                          <button
                                            type="button"
                                            onClick={() => setMobileMenuOpen(true)}
                                            className="lg:hidden p-2 rounded-lg border border-[#dcd3d7] text-[#4c3740] hover:bg-[#f5eff2]"
                                            aria-label="Open menu"
                                          >
                                            <MenuIcon className="w-4 h-4" />
                                          </button>

                                          {sidebarHidden && (
                                            <button
                                              type="button"
                                              onClick={() => setSidebarHidden(false)}
                                              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#dcd3d7] text-[#4c3740] hover:bg-[#f5eff2]"
                                              aria-label="Show sidebar"
                                              title="Show sidebar"
                                            >
                                              <MenuIcon className="w-4 h-4" />
                                            </button>
                                          )}

                                          <div className="hidden sm:flex items-center gap-2 text-sm">
                                            <span className="text-xs font-bold uppercase tracking-wider text-[#76626b]">
                                              {crumb.group}
                                            </span>
                                            <span className="text-[#bbaab2]">›</span>
                                            <span className="font-bold text-[#1f161a]">{crumb.label}</span>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2.5">
                                          <button
                                            type="button"
                                            onClick={() => refreshData(true)}
                                            disabled={refreshing}
                                            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#dcd3d7] bg-white hover:bg-[#f5eff2] text-xs font-bold text-[#4c3740] transition-colors"
                                            title="Refresh data"
                                          >
                                            <RefreshIcon
                                              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
                                            />
                                            <span className="hidden md:inline">Refresh</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => openCashModal(null)}
                                            className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#e4cf9b] bg-[#fdfaf3] hover:bg-[#faf2de] text-xs font-bold text-[#6d4e0e] transition-colors"
                                          >
                                            <PlusIcon className="w-3.5 h-3.5" />
                                            <span>Cash Entry</span>
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => openOrderModal(null)}
                                            className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-xs font-bold text-white transition-colors"
                                          >
                                            <PlusIcon className="w-3.5 h-3.5" />
                                            <span>New Order</span>
                                          </button>

                                          <Link
                                            href="/settings"
                                            className="hidden sm:inline-flex h-8 items-center px-3 rounded-lg border border-[#dcd3d7] bg-white hover:bg-[#f5eff2] text-xs font-bold text-[#4c3740]"
                                          >
                                            Settings
                                          </Link>
                                          <div className="relative">
                                            <button
                                              type="button"
                                              onClick={() => setProfileOpen((open) => !open)}
                                              aria-expanded={profileOpen}
                                              aria-label="Open profile menu"
                                              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#dcd3d7] bg-white px-2.5 text-xs font-bold text-[#4c3740] hover:bg-[#f5eff2]"
                                            >
                                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#fdf2f6] text-[10px] font-black text-[#6b1d3a]">
                                                {user.email.slice(0, 1).toUpperCase()}
                                              </span>
                                              <span className="hidden xl:inline">Profile</span>
                                            </button>
                                            {profileOpen && (
                                              <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-[#e6dfe3] bg-white p-2 shadow-lg">
                                                <div className="truncate px-3 py-2 text-xs font-medium text-[#76626b]">
                                                  {user.email}
                                                </div>
                                                <button
                                                  type="button"
                                                  onClick={async () => {
                                                    try {
                                                      await logout();
                                                      setProfileOpen(false);
                                                    } catch (err) {
                                                      notify(
                                                        err instanceof Error
                                                          ? err.message
                                                          : "Unable to sign out.",
                                                        "error",
                                                      );
                                                    }
                                                  }}
                                                  className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#6b1d3a] hover:bg-[#fdf2f6]"
                                                >
                                                  Sign out
                                                </button>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </header>

                                      {/* Backend Error Banner */}
                                      {error && (
                                        <div className="mx-5 sm:mx-6 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-4">
                                          <div className="text-sm font-medium">
                                            <strong>Connection Error:</strong> {error}. Make sure the API
                                            server is running on port 4000.
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => refreshData(false)}
                                            className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 shrink-0"
                                          >
                                            Retry
                                          </button>
                                        </div>
                                      )}

                                      {/* Full-Width Main Workspace */}
                                      <main className="flex-1 p-5 sm:p-6 w-full">
                                        {loading && !data ? (
                                          <div className="space-y-4 animate-pulse">
                                            <div className="h-8 w-52 bg-[#e6dfe3] rounded-lg" />
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                                              {[...Array(4)].map((_, i) => (
                                                <div
                                                  key={i}
                                                  className="h-24 bg-white rounded-xl border border-[#e6dfe3]"
                                                />
                                              ))}
                                            </div>
                                            <div className="h-72 bg-white rounded-xl border border-[#e6dfe3]" />
                                          </div>
                                        ) : (
                                          children
                                        )}
                                      </main>
                                  </div>

                                  <Toaster
                                    position="bottom-right"
                                    containerStyle={{ zIndex: 110 }}
                                    toastOptions={{
                                      duration: 3500,
                                      style: {
                                        background: "#ffffff",
                                        color: "#1f161a",
                                        border: "1px solid #e5e7eb",
                                        borderRadius: "12px",
                                        fontSize: "13px",
                                        fontWeight: 600,
                                        padding: "10px 14px",
                                        boxShadow: "0 10px 25px -5px rgba(16, 24, 40, 0.12)",
                                      },
                                      success: {
                                        iconTheme: {
                                          primary: "#10b981",
                                          secondary: "#ffffff",
                                        },
                                      },
                                      error: {
                                        style: {
                                          background: "#fff1f2",
                                          color: "#9f1239",
                                          border: "1px solid #fecdd3",
                                        },
                                        iconTheme: {
                                          primary: "#e11d48",
                                          secondary: "#ffffff",
                                        },
                                      },
                                    }}
                                  />

                                  <OrderModal />
                                  <CashModal />
                                  <StockMovementModal />
                                  <ProductModal />
                                  <MasterEntryModal />
                                </div>
                                );
}
