"use client";

import React, { useState } from "react";
import {
  useXico,
  type MasterModalOptions,
} from "@/context/XicoContext";
import type { CashTransaction, Settings } from "@/types/xico";
import { CashIcon } from "./Icons";
import { DatePicker } from "./ui/DatePicker";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";
import { Select } from "./ui/Select";

export function CashModal() {
  const {
    data,
    cashModal,
    closeCashModal,
    saveCash,
    openMasterModal,
    notify,
    todayDate,
  } = useXico();
  if (!cashModal.open) return null;

  return (
    <CashModalInner
      key={cashModal.editing?._id || `new-${todayDate}`}
      editing={cashModal.editing}
      settings={data?.settings}
      todayDate={todayDate}
      closeCashModal={closeCashModal}
      saveCash={saveCash}
      openMasterModal={openMasterModal}
      notify={notify}
    />
  );
}

function CashModalInner({
  editing,
  settings,
  todayDate,
  closeCashModal,
  saveCash,
  openMasterModal,
  notify,
}: {
  editing: CashTransaction | null;
  settings?: Settings;
  todayDate: string;
  closeCashModal: () => void;
  saveCash: (payload: Partial<CashTransaction>, id?: string) => Promise<void>;
  openMasterModal: (options: MasterModalOptions) => void;
  notify: (msg: string, type?: "success" | "error" | "info") => void;
}) {
  const categories = settings?.cashCategories || [];
  const modes = settings?.cashModes || [];
  const defaultCat = categories[0];

  const [date, setDate] = useState(editing?.date || todayDate);
  const [type, setType] = useState<"IN" | "OUT">(
    editing?.type || defaultCat?.defaultType || "OUT",
  );
  const [category, setCategory] = useState(
    editing?.category || defaultCat?.name || "",
  );
  const [description, setDescription] = useState(editing?.description || "");
  const [party, setParty] = useState(editing?.party || "");
  const [mode, setMode] = useState(editing?.mode || modes[0] || "");
  const [referenceNo, setReferenceNo] = useState(editing?.referenceNo || "");
  const [amount, setAmount] = useState(
    editing?.amount ? String(editing.amount) : "",
  );
  const [notes, setNotes] = useState(editing?.notes || "");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const categoriesForType = categories.filter(
    (item) => item.defaultType === type || (editing && item.name === category),
  );

  const handleTypeChange = (nextType: "IN" | "OUT") => {
    setType(nextType);
    const currentCategory = categories.find((item) => item.name === category);
    if (currentCategory?.defaultType !== nextType) {
      setCategory(
        categories.find((item) => item.defaultType === nextType)?.name || "",
      );
      setErrors((p) => ({ ...p, category: undefined }));
    }
  };

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    setErrors((p) => ({ ...p, category: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string | undefined> = {};
    const numAmount = Number(amount);
    if (!date) next.date = "Date is required.";
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      next.amount = "Enter a valid amount greater than 0.";
    }
    if (!category.trim()) next.category = "Category is required.";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    try {
      setSubmitting(true);
      await saveCash(
        {
          date,
          type,
          category,
          description: description.trim(),
          party: party.trim(),
          mode,
          referenceNo: referenceNo.trim(),
          amount: numAmount,
          notes: notes.trim(),
        },
        editing?._id,
      );
      closeCashModal();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save cash entry",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={closeCashModal}
      title={editing ? "Edit Cash Entry" : "New Cash Entry"}
      subtitle="Record incoming payment or business expense"
      icon={<CashIcon className="w-4 h-4" />}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={closeCashModal}
            className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="cash-entry-form"
            disabled={submitting}
            className="h-9 px-5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? "Saving..." : editing ? "Save Changes" : "Save Entry"}
          </button>
        </>
      }
    >
      <form
        id="cash-entry-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#f5eff2] rounded-xl">
          <button
            type="button"
            onClick={() => handleTypeChange("IN")}
            className={`py-2 rounded-lg font-semibold text-sm transition-all ${type === "IN"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-[#4c3740] hover:text-[#1f161a]"
              }`}
          >
            Cash In (Receipt)
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("OUT")}
            className={`py-2 rounded-lg font-semibold text-sm transition-all ${type === "OUT"
                ? "bg-rose-600 text-white shadow-xs"
                : "text-[#4c3740] hover:text-[#1f161a]"
              }`}
          >
            Cash Out (Expense)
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
          <Input
            label="Amount (₹) *"
            type="number"
            min={1}
            step="0.01"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setErrors((p) => ({ ...p, amount: undefined }));
            }}
            placeholder="0.00"
            leftAddon="₹"
            className="font-semibold tabular-nums"
            error={errors.amount}
          />

          <Select
            label="Category *"
            value={category}
            onChange={handleCategoryChange}
            error={errors.category}
            options={categoriesForType.map((c) => ({
              value: c.name,
              label: c.name,
              badge: c.defaultType,
            }))}
            createNewLabel="Category"
            onCreateNew={(prefill) =>
              openMasterModal({
                masterKey: "cashCategories",
                initialName: prefill,
                initialType: type,
                onSaved: (val, savedType) => {
                  setCategory(val);
                  setErrors((p) => ({ ...p, category: undefined }));
                  if (savedType) setType(savedType);
                },
              })
            }
          />
          <Select
            label="Payment Mode"
            value={mode}
            onChange={setMode}
            options={modes}
            createNewLabel="Payment Mode"
            onCreateNew={(prefill) =>
              openMasterModal({
                masterKey: "cashModes",
                initialName: prefill,
                onSaved: (val) => setMode(val),
              })
            }
          />

          <Input
            label="Paid To / Received From"
            type="text"
            value={party}
            onChange={(e) => setParty(e.target.value)}
            placeholder="Vendor, customer, or platform"
          />
          <Input
            label="Order ID / Bill No."
            type="text"
            value={referenceNo}
            onChange={(e) => setReferenceNo(e.target.value)}
            placeholder="Reference number"
          />
        </div>

        <Input
          label="Description"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Payment details"
        />

        <Input
          label="Notes"
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional bank or internal notes"
        />
      </form>
    </Modal >
  );
}
