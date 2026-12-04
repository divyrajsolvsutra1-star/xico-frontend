"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "../Icons";
import { FieldLabel } from "./FieldLabel";

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
}

interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: (SelectOption | string)[];
  placeholder?: string;
  size?: "sm" | "md";
  searchable?: boolean;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  onCreateNew?: (prefill: string) => void;
  createNewLabel?: string;
  className?: string;
}

export function Select({
  label,
  value,
  onChange,
  options,
  placeholder = "Select option",
  size = "md",
  searchable,
  disabled = false,
  required = false,
  error,
  onCreateNew,
  createNewLabel = "Add New",
  className = "",
}: SelectProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUp: boolean;
  }>({ top: 0, left: 0, width: 200, openUp: false });

  const normalized: SelectOption[] = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === "string" ? { value: opt, label: opt } : opt,
      ),
    [options],
  );

  const selected = normalized.find((o) => o.value === value);
  const showSearch = searchable ?? normalized.length > 7;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalized;
    return normalized.filter(
      (o) =>
        o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q),
    );
  }, [normalized, query]);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 240 && rect.top > spaceBelow;
    setCoords({
      top: openUp ? rect.top - 5 : rect.bottom + 5,
      left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 180) - 12),
      width: Math.max(rect.width, 160),
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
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

  const toggleOpen = () => {
    if (disabled) return;
    if (!open) {
      updatePosition();
      setQuery("");
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  const sizeClass = size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3 text-sm";

  return (
    <div className={`w-full ${className}`}>
      <FieldLabel label={label} required={required} />
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 rounded-lg border bg-white text-left transition-all ${sizeClass} ${error
          ? "border-rose-500"
          : open
            ? "border-[#6b1d3a] ring-2 ring-[#6b1d3a]/12"
            : "border-[#dcd3d7] hover:border-[#bbaab2]"
          } ${disabled ? "bg-[#f6f3f5] text-[#8d7982] cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span
          className={`truncate ${selected ? "text-[#1f161a] font-medium" : "text-[#9c8992]"
            }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDownIcon
          className={`w-3.5 h-3.5 text-[#76626b] shrink-0 transition-transform ${open ? "rotate-180 text-[#6b1d3a]" : ""
            }`}
        />
      </button>
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.openUp ? undefined : coords.top,
              bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              minWidth: coords.width,
              maxWidth: "min(360px, calc(100vw - 24px))",
            }}
            className="z-[100] rounded-xl border border-[#dfd5da] bg-white shadow-xl shadow-[#1f161a]/12 overflow-hidden"
          >
            {showSearch && (
              <div className="p-2 border-b border-[#efe9ec]">
                <div className="relative flex items-center">
                  <SearchIcon className="w-3.5 h-3.5 text-[#76626b] absolute left-2.5" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search..."
                    autoFocus
                    className="w-full pl-8 pr-2.5 py-1.5 text-sm rounded-md border border-[#dcd3d7] focus:outline-none focus:border-[#6b1d3a]"
                  />
                </div>
              </div>
            )}

            <div className="max-h-60 overflow-y-auto p-1">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-xs text-[#76626b]">
                  No options found
                </div>
              ) : (
                filtered.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value + opt.label}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm text-left transition-colors ${isSelected
                        ? "bg-[#6b1d3a]/10 text-[#6b1d3a] font-bold"
                        : "text-[#312228] hover:bg-[#f5eff2]"
                        }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {opt.badge && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold shrink-0 ${opt.badge === "IN"
                              ? "bg-emerald-50 text-emerald-700"
                              : opt.badge === "OUT"
                                ? "bg-rose-50 text-rose-700"
                                : "bg-[#f5eff2] text-[#4c3740]"
                              }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {
                        isSelected && (
                          <CheckIcon className="w-3.5 h-3.5 text-[#6b1d3a] shrink-0" />
                        )
                      }
                    </button >
                  );
                })
              )}
            </div>
            {
              onCreateNew && (
                <div className="p-1.5 border-t border-[#efe9ec] bg-[#faf8f9]">
                  <button
                    type="button"
                    onClick={() => {
                      const prefill = query.trim();
                      setOpen(false);
                      onCreateNew(prefill);
                    }}
                    className="w-full flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#6b1d3a] hover:bg-[#6b1d3a]/10 transition-colors"
                  >
                    <PlusIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {query.trim()
                        ? `Add "${query.trim()}"`
                        : createNewLabel}
                    </span>
                  </button>
                </div>
              )
            }
          </div >,
          document.body,
        )
      }
    </div >
  );
}
