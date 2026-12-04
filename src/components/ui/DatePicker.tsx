"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatDisplayDate, getTodayIST } from "@/lib/format";
import { FieldLabel } from "./FieldLabel";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
} from "../Icons";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  size?: "sm" | "md";
  className?: string;
}

function parseParts(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

function toIso(year: number, monthZero: number, day: number): string {
  const d = new Date(Date.UTC(year, monthZero, day));
  return d.toISOString().slice(0, 10);
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = "Select date",
  allowClear = false,
  disabled = false,
  required = false,
  error,
  size = "md",
  className = "",
}: DatePickerProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const parsed = parseParts(value);
  const [viewYear, setViewYear] = useState<number>(parsed?.year ?? 2026);
  const [viewMonth, setViewMonth] = useState<number>(parsed?.month ?? 11);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUp: boolean;
  }>({ top: 0, left: 0, openUp: false });

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popWidth = 296;
    const popHeight = 336;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popHeight && rect.top > spaceBelow;
    const left = Math.max(
      12,
      Math.min(rect.left, window.innerWidth - popWidth - 12),
    );
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open]);

  const handleOpen = () => {
    if (disabled) return;
    if (!open) {
      const refParts = parseParts(value) || parseParts(getTodayIST()) || {
        year: 2026,
        month: 11,
        day: 1,
      };
      setViewYear(refParts.year);
      setViewMonth(refParts.month);
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const daysGrid = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startOffset = (firstDayOfMonth.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const prevMonthDays = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();

    const cells: {
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }[] = [];

    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const d = prevMonthDays - i;
      const m = viewMonth === 0 ? 11 : viewMonth - 1;
      const y = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ iso: toIso(y, m, d), day: d, inCurrentMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        iso: toIso(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    while (cells.length < 42) {
      const d = cells.length - (startOffset + daysInMonth) + 1;
      const m = viewMonth === 11 ? 0 : viewMonth + 1;
      const y = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ iso: toIso(y, m, d), day: d, inCurrentMonth: false });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const sizeClass = size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3 text-sm";

  const years = useMemo(() => {
    const baseYear = parsed?.year || viewYear;
    const list: number[] = [];
    for (let y = baseYear - 5; y <= baseYear + 5; y += 1) list.push(y);
    return list;
  }, [parsed?.year, viewYear]);

  return (
    <div className={`w-full ${className}`}>
      <FieldLabel label={label} required={required} />

      <div
        ref={triggerRef}
        onClick={handleOpen}
        role="button"
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpen();
          }
        }}
        className={`w-full flex items-center justify-between gap-2 rounded-lg border bg-white transition-all select-none ${sizeClass} ${error
          ? "border-rose-500"
          : open
            ? "border-[#6b1d3a] ring-2 ring-[#6b1d3a]/12"
            : "border-[#dcd3d7] hover:border-[#bbaab2]"
          } ${disabled ? "bg-[#f6f3f5] text-[#8d7982] cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span
          className={`truncate tabular-nums ${value ? "text-[#1f161a] font-medium" : "text-[#9c8992]"
            }`}
        >
          {value ? formatDisplayDate(value) : placeholder}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {allowClear && value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="p-0.5 rounded hover:bg-[#f5eff2] text-[#76626b] hover:text-[#1f161a]"
              aria-label="Clear date"
            >
              <CloseIcon className="w-3 h-3" />
            </button>
          )}
          <CalendarIcon
            className={`w-3.5 h-3.5 ${open ? "text-[#6b1d3a]" : "text-[#76626b]"
              }`}
          />
        </div>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}

      {
        open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              top: coords.openUp ? undefined : coords.top,
              bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: 296,
            }}
            className="z-[100] rounded-xl border border-[#dfd5da] bg-white p-3.5 shadow-xl shadow-[#1f161a]/12"
          >
            <div className="flex items-center justify-between gap-1.5 mb-3">
              <div className="flex items-center gap-1">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  aria-label="Month"
                  className="text-xs font-bold text-[#1f161a] bg-[#faf8f9] border border-[#dcd3d7] rounded-md px-2 py-1 focus:outline-none focus:border-[#6b1d3a]"
                >
                  {MONTHS.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  aria-label="Year"
                  className="text-xs font-bold text-[#1f161a] bg-[#faf8f9] border border-[#dcd3d7] rounded-md px-2 py-1 focus:outline-none focus:border-[#6b1d3a]"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-1.5 rounded-lg border border-[#dcd3d7] text-[#4c3740] hover:bg-[#f5eff2]"
                  aria-label="Previous month"
                >
                  <ChevronLeftIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-1.5 rounded-lg border border-[#dcd3d7] text-[#4c3740] hover:bg-[#f5eff2]"
                  aria-label="Next month"
                >
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 mb-1">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="h-7 flex items-center justify-center text-xs font-bold text-[#8d7982]"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {daysGrid.map((cell) => {
                const isSelected = cell.iso === value;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      onChange(cell.iso);
                      setOpen(false);
                    }}
                    className={`h-8 rounded-lg text-xs tabular-nums flex items-center justify-center transition-colors ${isSelected
                      ? "bg-[#6b1d3a] text-white font-bold"
                      : cell.inCurrentMonth
                        ? "text-[#1f161a] hover:bg-[#f5eff2] font-medium"
                        : "text-[#c4b7bd] hover:bg-[#faf8f9]"
                      }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-[#efe9ec]">
              {allowClear ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange("");
                    setOpen(false);
                  }}
                  className="text-xs font-semibold text-[#76626b] hover:text-[#1f161a] px-2 py-1 rounded hover:bg-[#f5eff2]"
                >
                  Clear
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => {
                  const today = getTodayIST();
                  onChange(today);
                  setOpen(false);
                }}
                className="text-xs font-bold text-[#6b1d3a] hover:bg-[#6b1d3a]/10 px-2.5 py-1 rounded-md"
              >
                Today
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
