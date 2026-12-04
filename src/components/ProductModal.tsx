"use client";

import React, { useState } from "react";
import { useXico } from "@/context/XicoContext";
import { formatINR, formatPercent } from "@/lib/format";
import type { Product } from "@/types/xico";
import { StockIcon } from "./Icons";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";

export function ProductModal() {
  const { data, productModal, closeProductModal, saveProduct, notify } =
    useXico();
  if (!productModal.open) return null;

  return (
    <ProductModalInner
      key={productModal.editing?._id || "new-product"}
      editing={productModal.editing}
      onSaved={productModal.onSaved}
      gstRate={data?.settings?.gstRate ?? 0.18}
      closeProductModal={closeProductModal}
      saveProduct={saveProduct}
      notify={notify}
    />
  );
}

function ProductModalInner({
  editing,
  onSaved,
  gstRate,
  closeProductModal,
  saveProduct,
  notify,
}: {
  editing: Product | null;
  onSaved?: (product: Product) => void;
  gstRate: number;
  closeProductModal: () => void;
  saveProduct: (payload: Partial<Product>, id?: string) => Promise<Product>;
  notify: (msg: string, type?: "success" | "error" | "info") => void;
}) {
  const [code, setCode] = useState(editing?.code || "");
  const [name, setName] = useState(editing?.name || "");
  const [mrp, setMrp] = useState(editing ? String(editing.mrp) : "");
  const [sellingPrice, setSellingPrice] = useState(
    editing ? String(editing.sellingPrice) : "",
  );
  const [costPerUnit, setCostPerUnit] = useState(
    editing ? String(editing.costPerUnit) : "",
  );
  const [openingStock, setOpeningStock] = useState(
    editing ? String(editing.openingStock) : "0",
  );
  const [reorderLevel, setReorderLevel] = useState(
    editing ? String(editing.reorderLevel || 0) : "50",
  );
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const numSell = Number(sellingPrice) || 0;
  const numCost = Number(costPerUnit) || 0;
  const exGst = numSell / (1 + gstRate);
  const marginUnit = exGst - numCost;
  const marginPct = exGst > 0 ? marginUnit / exGst : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string | undefined> = {};
    if (!name.trim()) next.name = "Product name is required.";
    if (sellingPrice === "" || Number(sellingPrice) < 0) {
      next.sellingPrice = "Enter a valid selling price.";
    }
    if (costPerUnit === "" || Number(costPerUnit) < 0) {
      next.costPerUnit = "Enter a valid unit cost.";
    }
    if (mrp !== "" && Number(mrp) < 0) {
      next.mrp = "MRP cannot be negative.";
    }
    if (openingStock !== "" && Number(openingStock) < 0) {
      next.openingStock = "Opening stock cannot be negative.";
    }
    if (reorderLevel !== "" && Number(reorderLevel) < 0) {
      next.reorderLevel = "Reorder level cannot be negative.";
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    try {
      setSubmitting(true);
      const saved = await saveProduct(
        {
          code: code.trim().toUpperCase(),
          name: name.trim(),
          mrp: Number(mrp) || 0,
          sellingPrice: numSell,
          costPerUnit: numCost,
          openingStock: Math.max(0, Number(openingStock) || 0),
          reorderLevel: Math.max(0, Number(reorderLevel) || 0),
        },
        editing?._id,
      );
      onSaved?.(saved);
      closeProductModal();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save product",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={closeProductModal}
      title={editing ? `Edit Product (${editing.code})` : "Add Product"}
      subtitle={`Margins calculate ex-GST (${Math.round(gstRate * 100)}%)`}
      icon={<StockIcon className="w-4 h-4" />}
      size="md"
      zIndexClass="z-[70]"
      footer={
        <>
          <button
            type="button"
            onClick={closeProductModal}
            className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={submitting}
            className="h-9 px-5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-sm font-semibold disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : editing
                ? "Save Product"
                : "Add Product"}
          </button>
        </>
      }
    >
      <form
        id="product-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Input
            label="SKU Code"
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Auto"
            className="uppercase"
          />
          <div className="sm:col-span-2">
            <Input
              label="Product Name *"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="e.g. Vitamin C Glow Serum"
              error={errors.name}
            />
          </div>

          <Input
            label="MRP (₹)"
            type="number"
            min={0}
            value={mrp}
            onChange={(e) => {
              setMrp(e.target.value);
              setErrors((p) => ({ ...p, mrp: undefined }));
            }}
            leftAddon="₹"
            className="tabular-nums"
            error={errors.mrp}
          />
          <Input
            label="Selling Price (₹) *"
            type="number"
            min={0}
            value={sellingPrice}
            onChange={(e) => {
              setSellingPrice(e.target.value);
              setErrors((p) => ({ ...p, sellingPrice: undefined }));
            }}
            leftAddon="₹"
            className="tabular-nums"
            error={errors.sellingPrice}
          />
          <Input
            label="Cost / Unit (₹) *"
            type="number"
            min={0}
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
            label="Opening Stock"
            type="number"
            min={0}
            value={openingStock}
            onChange={(e) => {
              setOpeningStock(e.target.value);
              setErrors((p) => ({ ...p, openingStock: undefined }));
            }}
            className="tabular-nums"
            error={errors.openingStock}
          />
          <div className="sm:col-span-2">
            <Input
              label="Reorder Alert Level"
              type="number"
              min={0}
              value={reorderLevel}
              onChange={(e) => {
                setReorderLevel(e.target.value);
                setErrors((p) => ({ ...p, reorderLevel: undefined }));
              }}
              className="tabular-nums"
              error={errors.reorderLevel}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#e7d7b4] bg-[#fbf6ee] px-4 py-3 flex flex-wrap justify-between gap-4 text-sm">
          <div>
            <span className="text-[#785e27]">Ex-GST: </span>
            <strong className="tabular-nums">{formatINR(exGst)}</strong>
          </div>
          <div>
            <span className="text-[#785e27]">Margin / Unit: </span>
            <strong
              className={`tabular-nums ${marginUnit >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}
            >
              {formatINR(marginUnit)}
            </strong>
          </div>
          <div>
            <span className="text-[#785e27]">Margin %: </span>
            <strong className="tabular-nums">{formatPercent(marginPct)}</strong>
          </div>
        </div>
      </form>
    </Modal>
  );
}
