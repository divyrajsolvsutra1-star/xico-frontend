"use client";

import React, { useState } from "react";
import {
  useXico,
  type MasterModalOptions,
} from "@/context/XicoContext";
import { formatINR } from "@/lib/format";
import type { Product, Settings, StockMovement } from "@/types/xico";
import { StockIcon } from "./Icons";
import { DatePicker } from "./ui/DatePicker";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";
import { Select } from "./ui/Select";

export function StockMovementModal() {
  const {
    data,
    stockModal,
    closeStockModal,
    saveStockMovement,
    openMasterModal,
    openProductModal,
    notify,
    todayDate,
  } = useXico();
  if (!stockModal.open) return null;

  return (
    <StockMovementModalInner
      key={stockModal.editing?._id || `new-${todayDate}`}
      editing={stockModal.editing}
      products={data?.products || []}
      settings={data?.settings}
      todayDate={todayDate}
      closeStockModal={closeStockModal}
      saveStockMovement={saveStockMovement}
      openMasterModal={openMasterModal}
      openProductModal={openProductModal}
      notify={notify}
    />
  );
}

function StockMovementModalInner({
  editing,
  products,
  settings,
  todayDate,
  closeStockModal,
  saveStockMovement,
  openMasterModal,
  openProductModal,
  notify,
}: {
  editing: StockMovement | null;
  products: Product[];
  settings?: Settings;
  todayDate: string;
  closeStockModal: () => void;
  saveStockMovement: (
    payload: Partial<StockMovement>,
    id?: string,
  ) => Promise<void>;
  openMasterModal: (options: MasterModalOptions) => void;
  openProductModal: (
    editing?: Product | null,
    onSaved?: (product: Product) => void,
  ) => void;
  notify: (msg: string, type?: "success" | "error" | "info") => void;
}) {
  const firstProduct = products[0];
  const reasons = settings?.stockReasons || [];
  const defaultReason = reasons[0];

  const matchedEditProduct = editing
    ? products.find(
      (p) =>
        p._id === editing.productId ||
        p.name.trim().toLowerCase() === editing.productName.trim().toLowerCase(),
    )
    : undefined;

  const [date, setDate] = useState(editing?.date || todayDate);
  const [type, setType] = useState<"IN" | "OUT">(
    editing?.type || defaultReason?.defaultType || "IN",
  );
  const [reason, setReason] = useState(
    editing?.reason || defaultReason?.name || "",
  );
  const [productId, setProductId] = useState(
    matchedEditProduct?._id || editing?.productId || firstProduct?._id || "",
  );
  const [qty, setQty] = useState(String(editing?.qty ?? 50));
  const [batchNo, setBatchNo] = useState(editing?.batchNo || "");
  const [mfgDate, setMfgDate] = useState(editing?.mfgDate || "");
  const [expiryDate, setExpiryDate] = useState(editing?.expiryDate || "");
  const [costPerUnit, setCostPerUnit] = useState(
    String(editing ? editing.costPerUnit : firstProduct?.costPerUnit ?? 0),
  );
  const [supplierOrParty, setSupplierOrParty] = useState(
    editing?.supplierOrParty || "",
  );
  const [notes, setNotes] = useState(editing?.notes || "");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedProduct = products.find((p) => p._id === productId);
  const numQty = Math.max(0, Number(qty) || 0);
  const numCost = Math.max(0, Number(costPerUnit) || 0);
  const totalCost = numQty * numCost;

  const handleReasonChange = (val: string) => {
    setReason(val);
    setErrors((p) => ({ ...p, reason: undefined }));
    const matched = reasons.find((r) => r.name === val);
    if (matched) setType(matched.defaultType);
  };

  const handleProductChange = (newId: string) => {
    setProductId(newId);
    setErrors((p) => ({ ...p, productId: undefined }));
    const p = products.find((prod) => prod._id === newId);
    if (p) setCostPerUnit(String(p.costPerUnit));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string | undefined> = {};
    if (!date) next.date = "Date is required.";
    if (!reason) next.reason = "Select a reason.";
    if (!productId) next.productId = "Select a product.";
    if (!Number.isFinite(Number(qty)) || Number(qty) < 1) {
      next.qty = "Quantity must be at least 1.";
    }
    if (Number(costPerUnit) < 0) {
      next.costPerUnit = "Cost cannot be negative.";
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    try {
      setSubmitting(true);
      await saveStockMovement(
        {
          date,
          type,
          reason,
          productId,
          productName: selectedProduct?.name,
          qty: numQty,
          batchNo: batchNo.trim(),
          mfgDate,
          expiryDate,
          costPerUnit: numCost,
          totalCost,
          supplierOrParty: supplierOrParty.trim(),
          notes: notes.trim(),
        },
        editing?._id,
      );
      closeStockModal();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save movement",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={closeStockModal}
      title={editing ? "Edit Stock Entry" : "Record Stock Movement"}
      subtitle="Log production, purchases, damage, or sample adjustments"
      icon={<StockIcon className="w-4 h-4" />}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={closeStockModal}
            className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="stock-movement-form"
            disabled={submitting}
            className="h-9 px-5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-sm font-semibold disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : editing
                ? "Save Changes"
                : "Record Entry"}
          </button>
        </>
      }
    >
      <form
        id="stock-movement-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#f5eff2] rounded-xl">
          <button
            type="button"
            onClick={() => setType("IN")}
            className={`py-2 rounded-lg font-semibold text-sm transition-all ${type === "IN"
              ? "bg-emerald-600 text-white shadow-xs"
              : "text-[#4c3740] hover:text-[#1f161a]"
              }`}
          >
            Stock In
          </button>
          <button
            type="button"
            onClick={() => setType("OUT")}
            className={`py-2 rounded-lg font-semibold text-sm transition-all ${type === "OUT"
              ? "bg-rose-600 text-white shadow-xs"
              : "text-[#4c3740] hover:text-[#1f161a]"
              }`}
          >
            Stock Out
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <DatePicker
            label="Date *"
            value={date}
            onChange={(d) => {
              setDate(d);
              setErrors((p) => ({ ...p, date: undefined }));
            }}
            error={errors.date}
          />
          <Select
            label="Reason *"
            value={reason}
            onChange={handleReasonChange}
            error={errors.reason}
            options={reasons.map((r) => ({
              value: r.name,
              label: r.name,
              badge: r.defaultType,
            }))}
            createNewLabel="Reason"
            onCreateNew={(prefill) =>
              openMasterModal({
                masterKey: "stockReasons",
                initialName: prefill,
                initialType: type,
                onSaved: (val, savedType) => {
                  setReason(val);
                  setErrors((p) => ({ ...p, reason: undefined }));
                  if (savedType) setType(savedType);
                },
              })
            }
          />

          <div className="sm:col-span-2">
            <Select
              label="Product *"
              value={productId}
              onChange={handleProductChange}
              error={errors.productId}
              options={products.map((p) => ({
                value: p._id,
                label: `${p.code} · ${p.name} (Stock: ${p.currentStock})`,
              }))}
              createNewLabel="Product"
              onCreateNew={() =>
                openProductModal(null, (created) => {
                  setProductId(created._id);
                  setErrors((p) => ({ ...p, productId: undefined }));
                  if (!editing) {
                    setCostPerUnit(String(created.costPerUnit ?? 0));
                  }
                })
              }
            />
          </div>

          <Input
            label="Quantity *"
            type="number"
            min={1}
            value={qty}
            onChange={(e) => {
              setQty(e.target.value);
              setErrors((p) => ({ ...p, qty: undefined }));
            }}
            className="font-semibold tabular-nums"
            error={errors.qty}
          />
          <Input
            label="Cost / Unit (₹)"
            type="number"
            min={0}
            step="0.01"
            value={costPerUnit}
            onChange={(e) => {
              setCostPerUnit(e.target.value);
              setErrors((p) => ({ ...p, costPerUnit: undefined }));
            }}
            leftAddon="₹"
            className="tabular-nums"
            error={errors.costPerUnit}
          />

          <Input
            label="Batch No."
            type="text"
            value={batchNo}
            onChange={(e) => setBatchNo(e.target.value)}
            placeholder="e.g. B-2026-12"
          />
          <Input
            label="Supplier / Party"
            type="text"
            value={supplierOrParty}
            onChange={(e) => setSupplierOrParty(e.target.value)}
            placeholder="Manufacturer or recipient"
          />

          <DatePicker
            label="Mfg. Date"
            value={mfgDate}
            onChange={setMfgDate}
            allowClear
            placeholder="Select mfg. date"
          />
          <DatePicker
            label="Expiry Date"
            value={expiryDate}
            onChange={setExpiryDate}
            allowClear
            placeholder="Select expiry date"
          />
        </div>

        <Input
          label="Notes"
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional remarks"
        />

        {type === "OUT" &&
          selectedProduct &&
          numQty > selectedProduct.currentStock && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              Note: Current stock for {selectedProduct.name} is{" "}
              <strong>{selectedProduct.currentStock}</strong> (logging {numQty} OUT
              will leave {selectedProduct.currentStock - numQty}).
            </div>
          )}

        <div className="rounded-lg border border-[#e6dfe3] bg-[#faf8f9] px-3 py-2 text-xs text-[#5d4a52]">
          {type === "IN"
            ? "Include Batch No. and Expiry Date for production batches — batches expiring within 90 days are highlighted automatically."
            : "Use Stock Out only for samples, damage, or manual adjustments. Customer orders deduct stock automatically on Shipped/Delivered."}
        </div>

        <div className="rounded-xl border border-[#e7d7b4] bg-[#fbf6ee] px-4 py-3 flex items-center justify-between text-sm">
          <span className="font-medium text-[#785e27]">Total Cost</span>
          <strong className="text-base font-bold text-[#6b1d3a] tabular-nums">
            {formatINR(totalCost)}
          </strong>
        </div>
      </form>
    </Modal>
  );
}
