"use client";

import React from "react";

export function FieldLabel({
  label,
  required,
  htmlFor,
}: {
  label?: string;
  required?: boolean;
  htmlFor?: string;
}) {
  if (!label) return null;

  const hasTrailingStar = /\s*\*$/.test(label);
  const cleanText = hasTrailingStar ? label.replace(/\s*\*$/, "") : label;
  const isRequired = Boolean(required || hasTrailingStar);

  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-bold text-[#4c3740] mb-1"
    >
      {cleanText}
      {isRequired && (
        <span className="text-rose-600 font-bold ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
