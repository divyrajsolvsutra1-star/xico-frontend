"use client";

import React from "react";
import { FieldLabel } from "./FieldLabel";

interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: string;
  error?: string;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  inputSize?: "sm" | "md";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input(
    {
      label,
      hint,
      error,
      leftAddon,
      rightAddon,
      inputSize = "md",
      required,
      className = "",
      id,
      ...rest
    },
    ref,
  ) {
    const heightClass = inputSize === "sm" ? "h-8 text-xs" : "h-9 text-sm";

    return (
      <div className="w-full">
        <FieldLabel label={label} required={required} htmlFor={id} />
        <div
          className={`relative flex items-center rounded-lg border bg-white transition-all ${error
            ? "border-rose-500 focus-within:border-rose-600 focus-within:ring-2 focus-within:ring-rose-500/15"
            : "border-[#dcd3d7] hover:border-[#bbaab2] focus-within:border-[#6b1d3a] focus-within:ring-2 focus-within:ring-[#6b1d3a]/12"
            } ${rest.disabled ? "bg-[#f6f3f5] text-[#8d7982] cursor-not-allowed" : ""}`}
        >
          {leftAddon && (
            <span className="pl-3 text-[#76626b] flex items-center select-none text-xs font-bold">
              {leftAddon}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={error && id ? `${id}-error` : undefined}
            className={`w-full bg-transparent px-3 text-[#1f161a] placeholder:text-[#9c8992] focus:outline-none ${heightClass} ${leftAddon ? "pl-2" : ""
              } ${rightAddon ? "pr-2" : ""} ${className}`}
            {...rest}
          />
          {rightAddon && (
            <span className="pr-3 text-[#76626b] flex items-center select-none text-xs font-bold">
              {rightAddon}
            </span>
          )}
        </div>
        {error ? (
          <p
            id={id ? `${id}-error` : undefined}
            role="alert"
            className="mt-1 text-xs font-medium text-rose-600"
          >
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1 text-xs text-[#76626b]">{hint}</p>
        ) : null}
      </div>
    );
  },
);
