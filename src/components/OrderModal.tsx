"use client";

import React, { useState } from "react";
import {
  useXico,
  type MasterModalOptions,
} from "@/context/XicoContext";
import { formatINR } from "@/lib/format";
import {
  sanitizePhoneInput,
  validateEmail,
  validatePhone,
} from "@/lib/validation";
import type { Order, OrderItem, OrderStatus, Product, Settings } from "@/types/xico";
import { OrdersIcon, PlusIcon, TrashIcon } from "./Icons";
import { DatePicker } from "./ui/DatePicker";
import { Input } from "./ui/Input";
import { Modal } from "./ui/Modal";
import { Select } from "./ui/Select";

interface DraftItem {
  productId: string;
  qty: number;
}

export function OrderModal() {
  const {
    data,
    orderModal,
    closeOrderModal,
    saveOrder,
    openMasterModal,
    openProductModal,
    notify,
    todayDate,
  } = useXico();
  if (!orderModal.open) return null;

  return (
    <OrderModalInner
      key={orderModal.editing?._id || `new-${todayDate}`}
      editing={orderModal.editing}
      products={data?.products || []}
      settings={data?.settings}
      todayDate={todayDate}
      closeOrderModal={closeOrderModal}
      saveOrder={saveOrder}
      openMasterModal={openMasterModal}
      openProductModal={openProductModal}
      notify={notify}
    />
  );
}

function OrderModalInner({
  editing,
  products,
  settings,
  todayDate,
  closeOrderModal,
  saveOrder,
  openMasterModal,
  openProductModal,
  notify,
}: {
  editing: Order | null;
  products: Product[];
  settings?: Settings;
  todayDate: string;
  closeOrderModal: () => void;
  saveOrder: (payload: Partial<Order>, id?: string) => Promise<void>;
  openMasterModal: (options: MasterModalOptions) => void;
  openProductModal: (
    editing?: Product | null,
    onSaved?: (product: Product) => void,
  ) => void;
  notify: (msg: string, type?: "success" | "error" | "info") => void;
}) {
  const leadSources = settings?.leadSources || [];
  const telecallers = settings?.telecallers || [];
  const paymentModes = settings?.paymentModes || [];
  const orderStatuses = settings?.orderStatuses || [];
  const couriers = settings?.couriers || [];
  const paymentReceivedOptions = settings?.paymentReceivedOptions || [];

  const [orderDate, setOrderDate] = useState(editing?.orderDate || todayDate);
  const [customerName, setCustomerName] = useState(editing?.customerName || "");
  const [phone, setPhone] = useState(editing?.phone || "");
  const [email, setEmail] = useState(editing?.email || "");
  const [city, setCity] = useState(editing?.city || "");
  const [state, setState] = useState(editing?.state || "");
  const [leadSource, setLeadSource] = useState(
    editing?.leadSource || leadSources[0] || "",
  );
  const [telecaller, setTelecaller] = useState(
    editing?.telecaller || telecallers[0] || "",
  );
  const [items, setItems] = useState<DraftItem[]>(() => {
    if (editing?.items?.length) {
      return editing.items.map((it) => {
        const matched = products.find(
          (p) =>
            p._id === it.productId ||
            p.name.toLowerCase() === it.productName.toLowerCase(),
        );
        return {
          productId: matched?._id || it.productId || products[0]?._id || "",
          qty: it.qty || 1,
        };
      });
    }
    return products[0] ? [{ productId: products[0]._id, qty: 1 }] : [];
  });
  const [discount, setDiscount] = useState(String(editing?.discount || 0));
  const [shippingCharged, setShippingCharged] = useState(
    String(editing?.shippingCharged || 0),
  );
  const [paymentMode, setPaymentMode] = useState(
    editing ? editing.paymentMode || "" : paymentModes[0] || "",
  );
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(
    editing?.orderStatus || (orderStatuses[0] as OrderStatus) || "New",
  );
  const [courier, setCourier] = useState(editing?.courier || "");
  const [awbNumber, setAwbNumber] = useState(editing?.awbNumber || "");
  const [shipDate, setShipDate] = useState(editing?.shipDate || "");
  const [deliveredOrReturnedDate, setDeliveredOrReturnedDate] = useState(
    editing?.deliveredOrReturnedDate || "",
  );
  const [paymentReceived, setPaymentReceived] = useState(
    editing?.paymentReceived || paymentReceivedOptions[1] || "Pending",
  );
  const [courierCost, setCourierCost] = useState(
    String(editing?.courierCost || 0),
  );
  const [notes, setNotes] = useState(editing?.notes || "");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);

  const productMap = new Map(products.map((p) => [p._id, p]));
  const itemsValue = items.reduce((sum, it) => {
    const p = productMap.get(it.productId);
    return sum + (p ? p.sellingPrice * (Number(it.qty) || 0) : 0);
  }, 0);
  const productCost = items.reduce((sum, it) => {
    const p = productMap.get(it.productId);
    return sum + (p ? p.costPerUnit * (Number(it.qty) || 0) : 0);
  }, 0);
  const totalUnits = items.reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
  const numDiscount = Number(discount) || 0;
  const numShipping = Number(shippingCharged) || 0;
  const numCourierCost = Number(courierCost) || 0;
  const orderTotal = itemsValue - numDiscount + numShipping;
  const gstRate = settings?.gstRate ?? 0.18;
  const estDeliveredProfit =
    orderTotal / (1 + gstRate) - productCost - numCourierCost;

  const validateForm = () => {
    const next: Record<string, string | undefined> = {};
    if (!customerName.trim()) {
      next.customerName = "Customer name is required.";
    }
    if (!orderDate) {
      next.orderDate = "Order date is required.";
    }
    const phoneErr = validatePhone(phone, false);
    if (phoneErr) next.phone = phoneErr;
    const emailErr = validateEmail(email, false);
    if (emailErr) next.email = emailErr;

    const hasValidItem = items.some((it) => it.productId && Number(it.qty) > 0);
    if (!hasValidItem) {
      next.items = "Add at least one product with quantity 1 or more.";
    }
    if (orderStatus === "Shipped" && !shipDate) {
      next.shipDate = "Ship date is required when status is Shipped.";
    }
    if (
      (orderStatus === "Delivered" || orderStatus === "RTO") &&
      !deliveredOrReturnedDate
    ) {
      next.deliveredOrReturnedDate = `${orderStatus === "RTO" ? "Return" : "Delivery"
        } date is required when status is ${orderStatus}.`;
    }

    setErrors(next);
    return !Object.values(next).some(Boolean);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const validItems: Partial<OrderItem>[] = items
      .filter((it) => it.productId && Number(it.qty) > 0)
      .map((it) => {
        const p = productMap.get(it.productId)!;
        return {
          productId: p._id,
          productCode: p.code,
          productName: p.name,
          qty: Number(it.qty),
          unitPrice: p.sellingPrice,
          unitCost: p.costPerUnit,
        };
      });

    if (validItems.length === 0) {
      notify("Select at least one product", "error");
      return;
    }

    try {
      setSubmitting(true);
      await saveOrder(
        {
          orderDate,
          customerName: customerName.trim(),
          phone: phone.trim(),
          email: email.trim().toLowerCase(),
          city: city.trim(),
          state: state.trim(),
          leadSource,
          telecaller,
          items: validItems as OrderItem[],
          discount: Math.max(0, numDiscount),
          shippingCharged: Math.max(0, numShipping),
          paymentMode,
          orderStatus,
          courier,
          awbNumber: awbNumber.trim(),
          shipDate,
          deliveredOrReturnedDate,
          paymentReceived,
          courierCost: Math.max(0, numCourierCost),
          notes: notes.trim(),
        },
        editing?._id,
      );
      closeOrderModal();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save order",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={true}
      onClose={closeOrderModal}
      title={editing ? `Edit Order #${editing.orderId}` : "New Order"}
      subtitle="Customer details, product items, and dispatch tracking"
      icon={<OrdersIcon className="w-4 h-4" />}
      size="xl"
      footer={
        <>
          <button
            type="button"
            onClick={closeOrderModal}
            className="h-9 px-4 rounded-lg border border-[#dcd3d7] bg-white text-sm font-medium text-[#4c3740] hover:bg-[#f5eff2]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="order-form"
            disabled={submitting}
            className="h-9 px-5 rounded-lg bg-[#6b1d3a] hover:bg-[#53152c] text-white text-sm font-semibold disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : editing
                ? "Save Order"
                : "Create Order"}
          </button>
        </>
      }
    >
      <form
        id="order-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <DatePicker
            label="Order Date *"
            value={orderDate}
            onChange={(d) => {
              setOrderDate(d);
              setErrors((p) => ({ ...p, orderDate: undefined }));
            }}
            error={errors.orderDate}
          />
          <div className="sm:col-span-2">
            <Input
              label="Customer Name *"
              type="text"
              value={customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                setErrors((p) => ({ ...p, customerName: undefined }));
              }}
              placeholder="Full name"
              error={errors.customerName}
            />
          </div>

          <Input
            label="Mobile Number (10 digits)"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => {
              setPhone(sanitizePhoneInput(e.target.value));
              setErrors((p) => ({ ...p, phone: undefined }));
            }}
            onBlur={() =>
              setErrors((p) => ({ ...p, phone: validatePhone(phone, false) }))
            }
            placeholder="10-digit mobile"
            error={errors.phone}
          />
          <Input
            label="Customer Email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((p) => ({ ...p, email: undefined }));
            }}
            onBlur={() =>
              setErrors((p) => ({ ...p, email: validateEmail(email, false) }))
            }
            placeholder="name@example.com"
            error={errors.email}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <Input
              label="City"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
            />
            <Input
              label="State"
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="State"
            />
          </div>

          <Select
            label="Lead Source"
            value={leadSource}
            onChange={setLeadSource}
            options={leadSources}
            createNewLabel="Lead Source"
            onCreateNew={(prefill) =>
              openMasterModal({
                masterKey: "leadSources",
                initialName: prefill,
                onSaved: (val) => setLeadSource(val),
              })
            }
          />
          <Select
            label="Telecaller"
            value={telecaller}
            onChange={setTelecaller}
            options={telecallers}
            createNewLabel="Telecaller"
            onCreateNew={(prefill) =>
              openMasterModal({
                masterKey: "telecallers",
                initialName: prefill,
                onSaved: (val) => setTelecaller(val),
              })
            }
          />
          <Select
            label="Payment Mode"
            value={paymentMode}
            onChange={(val) => {
              setPaymentMode(val);
              if (val === "Prepaid" && !editing) {
                setPaymentReceived("Yes");
              }
            }}
            options={[
              { value: "", label: "Unassigned" },
              ...paymentModes.map((pm) => ({ value: pm, label: pm })),
            ]}
            createNewLabel="Payment Mode"
            onCreateNew={(prefill) =>
              openMasterModal({
                masterKey: "paymentModes",
                initialName: prefill,
                onSaved: (val) => {
                  setPaymentMode(val);
                  if (val === "Prepaid" && !editing) {
                    setPaymentReceived("Yes");
                  }
                },
              })
            }
          />
        </div>

        {/* Items Section */}
        <div className="rounded-xl border border-[#e6dfe3] bg-[#faf8f9] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6b1d3a]">
              Order Items
              <span className="text-rose-600 font-bold ml-0.5" aria-hidden="true">
                *
              </span>
            </span>
            <button
              type="button"
                onClick = {() => {
              setItems((prev) => [
                ...prev,
                { productId: products[0]?._id || "", qty: 1 },
            ]);
                setErrors((p) => ({...p, items: undefined }));
              }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6b1d3a] hover:underline"
            >
            <PlusIcon className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>
        {errors.items && (
          <p className="text-xs font-medium text-rose-600">{errors.items}</p>
        )}

        {items.map((item, idx) => {
          const p = productMap.get(item.productId);
          const isLowForQty = p && item.qty > p.availableToSell;
          return (
            <div
              key={idx}
              className="bg-white p-2.5 rounded-lg border border-[#e6dfe3] space-y-1.5"
            >
              <div className="grid grid-cols-12 gap-2.5 items-center">
                <div className="col-span-7">
                  <Select
                    size="sm"
                    value={item.productId}
                    onChange={(val) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, productId: val } : row,
                        ),
                      )
                    }
                    options={products.map((prod) => ({
                      value: prod._id,
                      label: `${prod.code} · ${prod.name} (₹${prod.sellingPrice})`,
                    }))}
                    createNewLabel="Product"
                    onCreateNew={() =>
                      openProductModal(null, (created) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, productId: created._id }
                              : row,
                          ),
                        ),
                      )
                    }
                  />
                </div>
                <div className="col-span-2">
                  <Input
                    inputSize="sm"
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) => {
                      const q = Math.max(1, Number(e.target.value) || 1);
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, qty: q } : row,
                        ),
                      );
                    }}
                    className="text-center tabular-nums"
                  />
                </div>
                <div className="col-span-2 text-right text-sm font-semibold text-[#1f161a] tabular-nums">
                  {p ? formatINR(p.sellingPrice * item.qty) : "—"}
                </div>
                <div className="col-span-1 flex justify-end">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-[#76626b] hover:text-rose-600 hover:bg-rose-50 rounded-md"
                      aria-label="Remove product"
                    >
                      <TrashIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              {isLowForQty && (
                <div className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1">
                  Note: Available stock for {p.name} is{" "}
                  <strong>{p.availableToSell}</strong> (requested {item.qty}).
                </div>
              )}
            </div>
          );
        })}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <Input
            label="Discount (₹)"
            inputSize="sm"
            type="number"
            min={0}
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            className="tabular-nums"
          />
          <Input
            label="Shipping Charged (₹)"
            inputSize="sm"
            type="number"
            min={0}
            value={shippingCharged}
            onChange={(e) => setShippingCharged(e.target.value)}
            className="tabular-nums"
          />
          <Input
            label="Courier Cost (₹)"
            inputSize="sm"
            type="number"
            min={0}
            value={courierCost}
            onChange={(e) => setCourierCost(e.target.value)}
            className="tabular-nums"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Select
          label="Order Status *"
          value={orderStatus}
          onChange={(val) => {
            const nextStatus = val as OrderStatus;
            setOrderStatus(nextStatus);
            if (nextStatus === "Shipped" && !shipDate) {
              setShipDate(todayDate);
              setErrors((p) => ({ ...p, shipDate: undefined }));
            }
            if (
              (nextStatus === "Delivered" || nextStatus === "RTO") &&
              !deliveredOrReturnedDate
            ) {
              setDeliveredOrReturnedDate(todayDate);
              setErrors((p) => ({
                ...p,
                deliveredOrReturnedDate: undefined,
              }));
            }
            if (nextStatus !== "Shipped") {
              setErrors((p) => ({ ...p, shipDate: undefined }));
            }
            if (nextStatus !== "Delivered" && nextStatus !== "RTO") {
              setErrors((p) => ({
                ...p,
                deliveredOrReturnedDate: undefined,
              }));
            }
          }}
          options={orderStatuses}
        />
        <Select
          label="Courier Partner"
          value={courier}
          onChange={setCourier}
          options={[
            { value: "", label: "Unassigned" },
            ...couriers.map((c) => ({ value: c, label: c })),
          ]}
          createNewLabel="Courier"
          onCreateNew={(prefill) =>
            openMasterModal({
              masterKey: "couriers",
              initialName: prefill,
              onSaved: (val) => setCourier(val),
            })
          }
        />
        <Input
          label="AWB / Tracking No."
          type="text"
          value={awbNumber}
          onChange={(e) => setAwbNumber(e.target.value)}
          placeholder="Tracking number"
        />

        <DatePicker
          label="Ship Date"
          required={orderStatus === "Shipped"}
          value={shipDate}
          onChange={(d) => {
            setShipDate(d);
            setErrors((p) => ({ ...p, shipDate: undefined }));
          }}
          error={errors.shipDate}
          allowClear
          placeholder="Not shipped"
        />
        <DatePicker
          label="Delivered / Returned Date"
          required={orderStatus === "Delivered" || orderStatus === "RTO"}
          value={deliveredOrReturnedDate}
          onChange={(d) => {
            setDeliveredOrReturnedDate(d);
            setErrors((p) => ({
              ...p,
              deliveredOrReturnedDate: undefined,
            }));
          }}
          error={errors.deliveredOrReturnedDate}
          allowClear
          placeholder="Not closed"
        />
        <Select
          label="Payment Received"
          value={paymentReceived}
          onChange={setPaymentReceived}
          options={paymentReceivedOptions}
        />
      </div>

      <Input
        label="Notes"
        type="text"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Optional order notes"
      />

      <div className="rounded-xl border border-[#e7d7b4] bg-[#fbf6ee] px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex flex-wrap gap-5">
          <div>
            <span className="text-[#785e27]">Units: </span>
            <strong className="tabular-nums">{totalUnits}</strong>
          </div>
          <div>
            <span className="text-[#785e27]">Items: </span>
            <strong className="tabular-nums">{formatINR(itemsValue)}</strong>
          </div>
          <div>
            <span className="text-[#785e27]">Total: </span>
            <strong className="text-[#6b1d3a] tabular-nums">
              {formatINR(orderTotal)}
            </strong>
          </div>
          <div>
            <span className="text-[#785e27]">Cost: </span>
            <strong className="tabular-nums">{formatINR(productCost)}</strong>
          </div>
          <div>
            <span className="text-[#785e27]">Est. Profit (ex-GST): </span>
            <strong
              className={`tabular-nums ${estDeliveredProfit >= 0 ? "text-emerald-700" : "text-rose-700"
                }`}
            >
              {formatINR(estDeliveredProfit)}
            </strong>
          </div>
        </div>
      </div>
    </form>
    </Modal >
  );
}
