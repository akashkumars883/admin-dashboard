"use client";

import React, { useState } from "react";
import { ORDER_STATUSES } from "@/data/orders";

const initialForm = {
  id: "",
  product: "",
  deliveryTrackingId: "",
  returnId: "",
  skuId: "",
  quantity: 1,
  price: "",
  settlementAmount: "",
  marketplace: "Direct",
  status: "Pending",
  date: new Date().toISOString().split("T")[0],
};

const getInitialFormState = (initialValues) => ({
  ...initialForm,
  ...initialValues,
  quantity: initialValues?.quantity ?? initialForm.quantity,
  price: initialValues?.price ?? initialForm.price,
  settlementAmount: initialValues?.settlementAmount ?? initialForm.settlementAmount,
  marketplace: initialValues?.marketplace ?? initialForm.marketplace,
  date: initialValues?.date ?? initialForm.date,
});

const AddOrderModal = ({
  open,
  onClose,
  onSubmit,
  initialValues = null,
  title = "Add Order",
  description = "Create a new order entry and save it directly to the orders table.",
  submitLabel = "Save Order",
}) => {
  const [form, setForm] = useState(() => getInitialFormState(initialValues));

  if (!open) {
    return null;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => {
      if (name === "price") {
        const nextForm = { ...prev, price: value };

        if (!prev.settlementAmount) {
          nextForm.settlementAmount = value;
        }

        return nextForm;
      }

      return { ...prev, [name]: value };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      ...form,
      quantity: Number(form.quantity),
      price: Number(form.price),
      settlementAmount: Number(form.settlementAmount || form.price),
    });
    setForm(initialForm);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-2xl rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-6 shadow-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h2>
            <p className="mt-1 text-sm text-gray-400">{description}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Order ID</span>
            <input required name="id" value={form.id} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="ORD-1050" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Product Name</span>
            <input required name="product" value={form.product} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="Product name" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Delivery Tracking ID</span>
            <input name="deliveryTrackingId" value={form.deliveryTrackingId} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="Tracking ID" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Return ID</span>
            <input name="returnId" value={form.returnId} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="Return ID" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">SKU ID</span>
            <input name="skuId" value={form.skuId} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="SKU ID" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Quantity</span>
            <input required min="1" type="number" name="quantity" value={form.quantity} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Selling Price</span>
            <input required min="0" step="0.01" type="number" name="price" value={form.price} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="12500" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Settlement Amount</span>
            <input required min="0" step="0.01" type="number" name="settlementAmount" value={form.settlementAmount} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" placeholder="12000" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Status</span>
            <select name="status" value={form.status} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Marketplace</span>
            <select name="marketplace" value={form.marketplace} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              <option value="Direct">Direct</option>
              <option value="Amazon">Amazon</option>
              <option value="Flipkart">Flipkart</option>
              <option value="Meesho">Meesho</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Order Date</span>
            <input required type="date" name="date" value={form.date} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50" />
          </label>
          <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">Cancel</button>
            <button type="submit" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-200">{submitLabel}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOrderModal;

