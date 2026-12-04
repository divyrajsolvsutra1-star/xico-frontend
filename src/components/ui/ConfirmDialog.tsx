"use client";

import React from "react";
import { AlertIcon } from "../Icons";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
          <Modal
            open={open}
            onClose={onCancel}
            title={title}
            size="sm"
            icon={<AlertIcon className="w-4 h-4" />}
            footer={
              <>
                <button
                  type="button"
                  onClick={onCancel}
                  className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
                >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className={`h-9 px-4 rounded-lg text-sm font-semibold text-white disabled:opacity-60 ${
                  variant === "danger"
                      ? "bg-rose-600 hover:bg-rose-700"
                : "bg-[#6b1d3a] hover:bg-[#53152c]"
            }`}
          >
              {loading ? "Processing..." : confirmLabel}
            </button>
        </>
      }
    >
  <p className="text-sm text-[#4c3740] leading-relaxed">{message}</p>
    </Modal >
  );
}
