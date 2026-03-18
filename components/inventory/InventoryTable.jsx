"use client";

import React from "react";
import { Download, Edit2, Minus, Plus, Trash2 } from "lucide-react";
import { formatInventoryCurrency, formatInventoryDate } from "@/data/inventory";

const STATUS_STYLES = {
  Healthy: "bg-emerald-500/15 text-emerald-300",
  "Low Stock": "bg-amber-500/15 text-amber-300",
  Critical: "bg-red-500/15 text-red-300",
};

const InventoryTable = ({
  products,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onDeleteSelected,
  onExport,
  onStockChange,
  onEditProduct,
}) => {
  const allSelected = products.length > 0 && products.every((product) => selectedIds.includes(product.id));

  return (
    <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Inventory Table</h3>
          <p className="mt-1 text-sm text-gray-400">Available stock is now calculated as total stocked minus sold stock.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onDeleteSelected} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"><Trash2 className="h-4 w-4" />Delete Selected</button>
          <button type="button" onClick={onExport} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"><Download className="h-4 w-4" />Export Inventory</button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-max border-separate border-spacing-y-3">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.18em] text-gray-500">
              <th className="px-4 py-3"><input type="checkbox" checked={allSelected} onChange={onToggleSelectAll} className="h-4 w-4 accent-white" /></th>
              <th className="px-4 py-3 font-medium">ID</th>
              <th className="px-4 py-3 font-medium">Product Name</th>
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Cost Price</th>
              <th className="px-4 py-3 font-medium">Selling Price</th>
              <th className="px-4 py-3 font-medium">Available Stock</th>
              <th className="px-4 py-3 font-medium">Total Stocked</th>
              <th className="px-4 py-3 font-medium">Sold Stock</th>
              <th className="px-4 py-3 font-medium">Low Stock Threshold</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="bg-gray-50 dark:bg-[#171717] text-sm text-gray-600 dark:text-gray-200">
                <td className="rounded-l-2xl px-4 py-4"><input type="checkbox" checked={selectedIds.includes(product.id)} onChange={() => onToggleSelect(product.id)} className="h-4 w-4 accent-white" /></td>
                <td className="px-4 py-4 font-medium text-gray-900 dark:text-white">{product.id}</td>
                <td className="px-4 py-4">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{product.name}</p>
                    <p className="mt-1 text-xs text-gray-500">{formatInventoryDate(product.createdAt)}</p>
                  </div>
                </td>
                <td className="px-4 py-4 text-gray-400">{product.sku}</td>
                <td className="px-4 py-4 text-gray-400">
                  <span className="inline-flex rounded-md bg-gray-200 dark:bg-[#2b2b2b] px-2 py-1 text-xs">
                    {product.category || "Uncategorized"}
                  </span>
                </td>
                <td className="px-4 py-4 text-gray-400">{product.location || "N/A"}</td>
                <td className="px-4 py-4">{formatInventoryCurrency(product.costPrice)}</td>
                <td className="px-4 py-4">{formatInventoryCurrency(product.sellingPrice)}</td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => onStockChange(product.id, -1)} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] p-1.5 text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="min-w-10 text-center font-medium text-gray-900 dark:text-white">{product.availableStock}</span>
                    <button type="button" onClick={() => onStockChange(product.id, 1)} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] p-1.5 text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </td>
                <td className="px-4 py-4 text-gray-400">{product.totalStock}</td>
                <td className="px-4 py-4 text-gray-400">{product.soldStock}</td>
                <td className="px-4 py-4 text-gray-400">{product.lowStockThreshold}</td>
                <td className="px-4 py-4">
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[product.status] ?? "bg-zinc-700 text-zinc-200"}`}>{product.status}</span>
                </td>
                <td className="rounded-r-2xl px-4 py-4">
                  <button
                    type="button"
                    onClick={() => onEditProduct(product)}
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-[#2b2b2b] hover:text-gray-900 dark:text-white"
                    title="Edit Product"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {products.length === 0 ? <div className="rounded-2xl border border-dashed border-gray-300 dark:border-[#323232] px-4 py-12 text-center text-sm text-gray-400">No inventory items found for the current search and filters.</div> : null}
    </section>
  );
};

export default InventoryTable;