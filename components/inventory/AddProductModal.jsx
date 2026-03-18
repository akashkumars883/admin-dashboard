"use client";

import React, { useState } from "react";

const initialForm = {
  name: "",
  sku: "",
  category: "Uncategorized",
  location: "",
  costPrice: "",
  sellingPrice: "",
  currentStock: 0,
  soldStock: 0,
  lowStockThreshold: 10,
};

const INVENTORY_CATEGORIES = [
  "Uncategorized",
  "Apparel",
  "Electronics",
  "Furniture",
  "Home Goods",
  "Beauty",
  "Health",
  "Sports",
  "Toys",
  "Office Supplies",
];

const AddProductModal = ({ open, onClose, onSubmit, initialProduct = null }) => {
  const [form, setForm] = useState(initialForm);

  React.useEffect(() => {
    if (open) {
      if (initialProduct) {
        setForm({
          ...initialProduct,
          currentStock: initialProduct.totalStock,
        });
      } else {
        setForm(initialForm);
      }
    }
  }, [open, initialProduct]);

  if (!open) {
    return null;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit({
      ...form,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      currentStock: Number(form.currentStock),
      soldStock: initialProduct ? initialProduct.soldStock : 0,
      lowStockThreshold: Number(form.lowStockThreshold),
    });
    setForm(initialForm);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-3xl rounded-2xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#151515] p-6 shadow-2xl">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              {initialProduct ? "Edit Product" : "Add Product"}
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              {initialProduct ? "Update the details for this inventory item." : "Create a product and save it directly to the inventory table."}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">Close</button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="mb-2 block text-sm text-gray-300">Product Name</span><input required name="name" value={form.name} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" placeholder="Product name" /></label>
          <label className="block"><span className="mb-2 block text-sm text-gray-300">SKU</span><input required name="sku" value={form.sku} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" placeholder="SKU code" /></label>
          
          <label className="block">
            <span className="mb-2 block text-sm text-gray-300">Category</span>
            <select name="category" value={form.category} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              {INVENTORY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2"><span className="mb-2 block text-sm text-gray-300">Location / Bin</span><input name="location" value={form.location} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" placeholder="Aisle 5, Shelf B" /></label>

          <label className="block"><span className="mb-2 block text-sm text-gray-300">Cost Price</span><input required type="number" min="0" name="costPrice" value={form.costPrice} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" placeholder="220" /></label>
          <label className="block"><span className="mb-2 block text-sm text-gray-300">Selling Price</span><input required type="number" min="0" name="sellingPrice" value={form.sellingPrice} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" placeholder="320" /></label>
          <label className="block"><span className="mb-2 block text-sm text-gray-300">Current Stock</span><input required type="number" min="0" name="currentStock" value={form.currentStock} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" /></label>
          <div className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-sm text-gray-400">
            Sold stock is now synced automatically from orders.
          </div>
          <label className="block sm:col-span-2"><span className="mb-2 block text-sm text-gray-300">Low Stock Threshold</span><input required type="number" min="0" name="lowStockThreshold" value={form.lowStockThreshold} onChange={handleChange} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none focus:border-white/50" /></label>
          <div className="sm:col-span-2 flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">Cancel</button>
            <button type="submit" className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-200">
              {initialProduct ? "Save Changes" : "Save Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProductModal;
