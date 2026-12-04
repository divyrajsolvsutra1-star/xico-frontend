"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "../Icons";
import { Select } from "./Select";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T, index: number) => React.ReactNode;
  headerClassName?: string;
  cellClassName?: string;
  width?: string;
  stickyLeft?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  emptyMessage?: string;
  rowClassName?: (row: T) => string;
  footer?: React.ReactNode;
  toolbar?: React.ReactNode;
  stickyHeader?: boolean;
  maxBodyHeightClass?: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  defaultPageSize = 10,
  pageSizeOptions = [10, 25, 50, 100],
  emptyMessage = "No records found.",
  rowClassName,
  footer,
  toolbar,
  stickyHeader = false,
  maxBodyHeightClass = "",
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return data;

    const copy = [...data];
    copy.sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      const as = String(av ?? "");
      const bs = String(bv ?? "");
      return sortDir === "asc" ? as.localeCompare(bs) : bs.localeCompare(as);
    });
    return copy;
  }, [data, columns, sortKey, sortDir]);

  const totalItems = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safePage, pageSize]);

  const startIndex = (safePage - 1) * pageSize;
  const fromItem = totalItems === 0 ? 0 : startIndex + 1;
  const toItem = Math.min(totalItems, startIndex + pageSize);

  const handleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable || !col.sortValue) return;
    if (sortKey === col.key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col.key);
      setSortDir("asc");
    }
    setPage(1);
  };

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - Math.floor(maxButtons / 2));
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p += 1) pages.push(p);
    return pages;
  }, [safePage, totalPages]);

  return (
      <div className="rounded-xl bg-white border border-[#e5e7eb] shadow-[0_1px_2px_rgba(16,24,40,0.03)] overflow-hidden">
        {toolbar && (
        <div className="px-5 py-3.5 border-b border-[#e5e7eb] bg-white">
          {toolbar}
        </div>
        )}

                      <div className={`overflow-x-auto ${maxBodyHeightClass}`}>
                        <table className="w-full text-sm">
                          <thead className={stickyHeader ? "sticky top-0 z-10" : ""}>
                            <tr className="bg-[#f8f9fb] text-[#5c4b53] border-b border-[#e5e7eb]">
                              {columns.map((col) => {
                                const alignClass =
                                  col.align === "right"
                                    ? "text-right"
                                    : col.align === "center"
                                      ? "text-center"
                                      : "text-left";
                                const isSorted = sortKey === col.key;
                                return (
                                  <th
                                    key={col.key}
                                    style={{
                                      ...(col.width ? { width: col.width } : {}),
                                      ...(col.stickyLeft !== undefined
                                        ? {
                                            position: "sticky" as const,
                                            left: col.stickyLeft,
                                          }
                                        : {}),
                                    }}
                                    onClick={() => handleSort(col)}
                                    className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider whitespace-nowrap ${alignClass} ${col.sortable
                                        ? "cursor-pointer select-none hover:bg-[#f1f3f6]"
                                        : ""
                                      } ${col.stickyLeft !== undefined ? "z-20 bg-[#f8f9fb]" : ""
                                      } ${col.headerClassName || ""}`}
                                  >
                                    <span className="inline-flex items-center gap-1.5">
                                      {col.header}
                                      {col.sortable && (
                                        <span className="text-[11px] opacity-75">
                                          {isSorted ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
                                        </span>
                                      )}
                                    </span>
                                  </th>
                                );
                              })}
                            </tr>
                          </thead>

                            <tbody className="divide-y divide-[#f1eff2]">
                              {pagedRows.length === 0 ? (
                                <tr>
                                  <td
                                    colSpan={columns.length}
                                    className="px-4 py-12 text-center text-sm text-[#76626b]"
                                  >
                                    {emptyMessage}
                                  </td>
                                </tr>
                              ) : (
                                pagedRows.map((row, idx) => (
                                  <tr
                                    key={rowKey(row, startIndex + idx)}
                                    className={`hover:bg-[#faf7f8] transition-colors ${rowClassName ? rowClassName(row) : ""
                                      }`}
                                  >
                                    {columns.map((col) => {
                                      const alignClass =
                                        col.align === "right"
                                          ? "text-right"
                                          : col.align === "center"
                                            ? "text-center"
                                            : "text-left";
                                      return (
                                        <td
                                          key={col.key}
                                          style={{
                                            ...(col.width ? { width: col.width } : {}),
                                            ...(col.stickyLeft !== undefined
                                              ? {
                                                  position: "sticky" as const,
                                                  left: col.stickyLeft,
                                                }
                                              : {}),
                                          }}
                                          className={`px-4 py-3 text-sm text-[#1f161a] ${alignClass} ${col.stickyLeft !== undefined ? "z-10 bg-white" : ""
                                          } ${col.cellClassName || ""}`}
                                        >
                                          {col.render(row, startIndex + idx)}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))
                              )}
                            </tbody>

                            {footer && (
                                <tfoot className="bg-[#f8f9fb] border-t border-[#e5e7eb] font-bold text-sm">
                                  {footer}
                                </tfoot>
          )}
                              </table>
      </div>

                          {/* Pagination Bar */}
                            <div className="px-4 py-2.5 border-t border-[#e5e7eb] bg-[#f8f9fb] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5d4a52]">
                              <div className="flex items-center gap-2.5">
                                <span>
                                  Showing <strong className="text-[#1f161a]">{fromItem}</strong>–
                                  <strong className="text-[#1f161a]">{toItem}</strong> of{" "}
                                  <strong className="text-[#1f161a]">{totalItems}</strong>
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <span>Rows:</span>
                                  <div className="w-20">
                                    <Select
                                      size="sm"
                                      searchable={false}
                                      value={String(pageSize)}
                                      onChange={(val) => {
                                        setPageSize(Number(val));
                                        setPage(1);
                                      }}
                                      options={pageSizeOptions.map((n) => ({
                                        value: String(n),
                                        label: String(n),
                                      }))}
                                    />
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={safePage <= 1}
                                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                                  className="h-8 px-2.5 rounded-lg border border-[#dfd5da] bg-white hover:bg-[#f5eff2] text-[#3f2c34] disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1 font-semibold"
                                >
                                  <ChevronLeftIcon className="w-3.5 h-3.5" />
                                  Prev
                                </button>

                                {pageNumbers.map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() => setPage(num)}
                                    className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-bold border transition-colors ${num === safePage
                                        ? "bg-[#6b1d3a] text-white border-[#6b1d3a]"
                                        : "bg-white text-[#3f2c34] border-[#dfd5da] hover:bg-[#f5eff2]"
                                      }`}
                                  >
                                    {num}
                                  </button>
                                ))}

                                <button
                                  type="button"
                                  disabled={safePage >= totalPages}
                                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                  className="h-8 px-2.5 rounded-lg border border-[#dfd5da] bg-white hover:bg-[#f5eff2] text-[#3f2c34] disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1 font-semibold"
                                >
                                  Next
                                  <ChevronRightIcon className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                          );
}
