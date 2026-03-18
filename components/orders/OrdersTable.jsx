"use client";

import Link from "next/link";
import React from "react";
import { ChevronDown, Download, Eye, Pencil, Trash2 } from "lucide-react";
import {
  formatCurrency,
  formatOrderDate,
  getOrderFinancials,
  getSettlementAmount,
  ORDER_STATUSES,
} from "@/data/orders";

const statusStyles = {
  Pending: "bg-amber-500/15 text-amber-300",
  Processing: "bg-sky-500/15 text-sky-300",
  Shipped: "bg-violet-500/15 text-violet-300",
  Delivered: "bg-emerald-500/15 text-emerald-300",
  Cancelled: "bg-red-500/15 text-red-300",
};

const OrdersTable = ({
  inventory,
  orders,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onStatusChange,
  onDeleteSelected,
  onBulkStatusChange,
  onExport,
  onEditOrder,
}) => {
  const allSelected = orders.length > 0 && orders.every((order) => selectedIds.includes(order.id));

  return (
    <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Orders List</h3>
          <p className="mt-1 text-sm text-gray-400">
            Manage statuses, review details, and export filtered results.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <select onChange={(event) => { if (event.target.value) { onBulkStatusChange(event.target.value); event.target.value = ""; } }} className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-sm text-gray-900 dark:text-white outline-none" defaultValue="">
            <option value="" disabled>Bulk action</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>Mark as {status}</option>
            ))}
          </select>
          <button type="button" onClick={onDeleteSelected} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
            <Trash2 className="h-4 w-4" />
            Delete Selected
          </button>
          <button type="button" onClick={onExport} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
            <Download className="h-4 w-4" />
            Export Orders
          </button>
        </div>
      </div>

      <div className="hide-scrollbar overflow-x-auto pb-2">
        <table className="w-full min-w-max border-separate border-spacing-y-3">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.18em] text-gray-500">
              <th className="sticky left-0 z-20 w-14 bg-white dark:bg-[#1b1b1b] px-4 py-3"><input type="checkbox" checked={allSelected} onChange={onToggleSelectAll} className="h-4 w-4 accent-white" /></th>
              <th className="sticky left-14 z-20 w-52 bg-white dark:bg-[#1b1b1b] px-4 py-3 font-medium">Order ID</th>
              <th className="w-[320px] px-4 py-3 font-medium">Product Name</th>
              <th className="w-48 px-4 py-3 font-medium">Delivery Tracking ID</th>
              <th className="w-40 px-4 py-3 font-medium">Return ID</th>
              <th className="w-40 px-4 py-3 font-medium">SKU ID</th>
              <th className="w-24 px-4 py-3 font-medium">Quantity</th>
              <th className="w-32 px-4 py-3 font-medium">Selling Price</th>
              <th className="w-40 px-4 py-3 font-medium">Settlement Amount</th>
              <th className="w-36 px-4 py-3 font-medium">Marketplace</th>
              <th className="w-36 px-4 py-3 font-medium">Estimated Cost</th>
              <th className="w-36 px-4 py-3 font-medium">Profit / Loss</th>
              <th className="w-32 px-4 py-3 font-medium">Order Date</th>
              <th className="w-32 px-4 py-3 font-medium">Status</th>
              <th className="w-44 px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const financials = getOrderFinancials(order, inventory);
              const netClassName =
                order.status === "Cancelled"
                  ? "text-gray-500"
                  : financials.net >= 0
                    ? "text-emerald-300"
                    : "text-red-300";

              return (
                <tr key={order.id} className="bg-gray-50 dark:bg-[#171717] text-sm text-gray-600 dark:text-gray-200">
                  <td className="sticky left-0 z-10 rounded-l-2xl bg-gray-50 dark:bg-[#171717] px-4 py-4"><input type="checkbox" checked={selectedIds.includes(order.id)} onChange={() => onToggleSelect(order.id)} className="h-4 w-4 accent-white" /></td>
                  <td className="sticky left-14 z-10 bg-gray-50 dark:bg-[#171717] px-4 py-4 font-medium text-gray-900 dark:text-white">{order.id}</td>
                  <td className="max-w-[320px] px-4 py-4">{order.product}</td>
                  <td className="px-4 py-4 text-gray-400">{order.deliveryTrackingId || "-"}</td>
                  <td className="px-4 py-4 text-gray-400">{order.returnId || "-"}</td>
                  <td className="px-4 py-4 text-gray-400">{order.skuId || "-"}</td>
                  <td className="px-4 py-4">{order.quantity}</td>
                  <td className="whitespace-nowrap px-4 py-4">{formatCurrency(order.price)}</td>
                  <td className="whitespace-nowrap px-4 py-4">{formatCurrency(getSettlementAmount(order))}</td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-medium ${
                        order.marketplace === "Amazon"
                          ? "bg-amber-500/15 text-amber-400"
                          : order.marketplace === "Flipkart"
                            ? "bg-blue-500/15 text-blue-400"
                            : order.marketplace === "Meesho"
                              ? "bg-pink-500/15 text-pink-400"
                              : "bg-gray-500/15 text-gray-400"
                      }`}
                    >
                      {order.marketplace || "Direct"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-gray-300">{formatCurrency(financials.estimatedCost)}</td>
                  <td className={`whitespace-nowrap px-4 py-4 font-medium ${netClassName}`}>
                    {order.status === "Cancelled" ? "Excluded" : formatCurrency(financials.net)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-gray-400">{formatOrderDate(order.date)}</td>
                  <td className="px-4 py-4">
                    <div className="relative">
                      <select value={order.status} onChange={(event) => onStatusChange(order.id, event.target.value)} className={`appearance-none rounded-full px-3 py-2 pr-8 text-xs font-medium outline-none ${statusStyles[order.status]}`}>
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status} className="bg-gray-50 dark:bg-[#111111] text-gray-900 dark:text-white">{status}</option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-900 dark:text-white" />
                    </div>
                  </td>
                  <td className="rounded-r-2xl px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => onEditOrder(order)} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
                        <Pencil className="h-4 w-4" />
                        Edit
                      </button>
                      <Link href={`/orders/${order.id}`} className="inline-flex items-center gap-2 rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
                        <Eye className="h-4 w-4" />
                        View
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 dark:border-[#323232] px-4 py-12 text-center text-sm text-gray-400">
          No orders found for the current search and filters.
        </div>
      ) : null}
    </section>
  );
};

export default OrdersTable;
