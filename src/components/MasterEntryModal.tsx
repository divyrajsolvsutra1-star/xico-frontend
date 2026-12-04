"use client";

import React, { useState } from "react";
import { useXico, type MasterKey } from "@/context/XicoContext";
import { SettingsIcon } from "./Icons";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";
import { Select } from "./ui/Select";

const MASTER_META: Record<
  MasterKey,
  { title: string; singular: string; typed?: boolean; defaultType?: "IN" | "OUT" }
> = {
  leadSources: { title: "Lead Source", singular: "lead source" },
  telecallers: { title: "Telecaller", singular: "telecaller" },
  couriers: { title: "Courier Partner", singular: "courier partner" },
  paymentModes: { title: "Order Payment Mode", singular: "payment mode" },
  cashModes: { title: "Cash Payment Mode", singular: "payment mode" },
  cashCategories: {
    title: "Cash Category",
    singular: "cash category",
    typed: true,
    defaultType: "OUT",
  },
  stockReasons: {
    title: "Stock Reason",
    singular: "stock reason",
    typed: true,
    defaultType: "IN",
  },
};

export function MasterEntryModal() {
  const { data, masterModal, closeMasterModal, saveSettings, notify } =
    useXico();
  if (!masterModal.open || !masterModal.masterKey || !data?.settings) {
    return null;
  }

  return (
    <MasterEntryModalInner
      key={`${masterModal.masterKey}-${masterModal.editingIndex ?? "new"}-${masterModal.initialName || ""}`}
      masterKey={masterModal.masterKey}
      initialName={masterModal.initialName || ""}
      initialType={masterModal.initialType}
      editingIndex={masterModal.editingIndex ?? null}
      onSaved={masterModal.onSaved}
      settings={data.settings}
      closeMasterModal={closeMasterModal}
      saveSettings={saveSettings}
      notify={notify}
    />
  );
}

function MasterEntryModalInner({
  masterKey,
  initialName,
  initialType,
  editingIndex,
  onSaved,
  settings,
  closeMasterModal,
  saveSettings,
  notify,
}: {
  masterKey: MasterKey;
  initialName: string;
  initialType?: "IN" | "OUT";
  editingIndex: number | null;
  onSaved?: (name: string, defaultType?: "IN" | "OUT") => void;
  settings: NonNullable<ReturnType<typeof useXico>["data"]>["settings"];
  closeMasterModal: () => void;
  saveSettings: ReturnType<typeof useXico>["saveSettings"];
  notify: ReturnType<typeof useXico>["notify"];
}) {
  const meta = MASTER_META[masterKey];
  const isEditing = editingIndex !== null && editingIndex >= 0;

  const [name, setName] = useState(initialName);
  const [defaultType, setDefaultType] = useState<"IN" | "OUT">(
    initialType || meta.defaultType || "OUT",
  );
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = name.trim();
    if (!val) {
      setError(`Enter a valid ${meta.singular} name.`);
      return;
    }

    try {
      setSaving(true);
      if (meta.typed) {
        const list =
          masterKey === "cashCategories"
            ? [...settings.cashCategories]
            : [...settings.stockReasons];

        const duplicate = list.some(
          (item, idx) =>
            idx !== editingIndex &&
            item.name.toLowerCase() === val.toLowerCase(),
        );
        if (duplicate) {
          setError(`"${val}" already exists in ${meta.title}s.`);
          return;
        }

        if (isEditing) {
          list[editingIndex] = { name: val, defaultType };
        } else {
          list.push({ name: val, defaultType });
        }
        await saveSettings({ [masterKey]: list });
        onSaved?.(val, defaultType);
      } else {
        const list = [...(settings[masterKey] as string[])];
        const duplicate = list.some(
          (item, idx) =>
            idx !== editingIndex && item.toLowerCase() === val.toLowerCase(),
        );
        if (duplicate) {
          setError(`"${val}" already exists in ${meta.title}s.`);
          return;
        }

        if (isEditing) {
          list[editingIndex] = val;
        } else {
          list.push(val);
        }
        await saveSettings({ [masterKey]: list });
        onSaved?.(val);
      }

      closeMasterModal();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save master entry",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={closeMasterModal}
      zIndexClass="z-[70]"
      size="sm"
      title={isEditing ? `Edit ${meta.title}` : `Add ${meta.title}`}
      subtitle={`Saves directly to Settings & Masters (${meta.title}s)`}
      icon={<SettingsIcon className="w-4 h-4" />}
      footer={
        <>
          <button
            type="button"
            onClick={closeMasterModal}
            className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="master-entry-form"
            disabled={saving}
            className="h-9 px-5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving ? "Saving..." : isEditing ? "Save Changes" : `Add ${meta.title}`}
          </button>
        </>
      }
    >
      <form
        id="master-entry-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        <Input
          label={`${meta.title} Name *`}
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(undefined);
          }}
          placeholder={`Enter ${meta.singular} name`}
          autoFocus
          error={error}
        />

        {meta.typed && (
          <Select
            label="Default Type *"
            searchable={false}
            value={defaultType}
            onChange={(val) => setDefaultType(val as "IN" | "OUT")}
            options={[
              { value: "IN", label: "IN (Receipt / Stock In)", badge: "IN" },
              { value: "OUT", label: "OUT (Expense / Stock Out)", badge: "OUT" },
            ]}
          />
        )}
      </form>
    </Modal>
  );
}
