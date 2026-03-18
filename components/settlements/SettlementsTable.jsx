"use client";

import React from "react";
import { formatCurrency, getOrderFinancials } from "@/data/orders";

const STATUS_STYLES = {
  Delivered: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  Processing: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  Shipped: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20",
  Pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  Cancelled: "bg-red-500/10 text-red-500 border-red-500/20",
};

const SettlementsTable = ({ orders, inventory, settings = null }) => {
  if (!orders || orders.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#1a1a1a]">
        <p className="text-sm text-gray-500">No settlement data matches the selected criteria.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] shadow-lg">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#171717] text-xs uppercase tracking-wider text-gray-400">
              <th className="rounded-tl-2xl px-4 py-3 font-medium">Order ID</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Platform</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Settlement Amt</th>
              <th className="px-4 py-3 font-medium text-right">Est. Cost</th>
              <th className="rounded-tr-2xl px-4 py-3 font-medium text-right">Net Profit / Loss</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262626]">
            {orders.map((order) => {
              const fins = getOrderFinancials(order, inventory, settings);
              const orderDate = new Date(order.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric"
              });

              return (
                <tr key={order.id} className="text-sm transition-colors hover:bg-gray-50 dark:hover:bg-[#202020]">
                  <td className="px-4 py-4 font-medium text-gray-900 dark:text-white">#{order.id}</td>
                  <td className="px-4 py-4 text-gray-400">{orderDate}</td>
                  <td className="px-4 py-4">
                    <span className="inline-flex rounded-md bg-[#2b2b2b] px-2 py-1 text-xs text-gray-300">
                      {order.marketplace || "Direct"}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[order.status] || "bg-gray-500/10 text-gray-400 border-gray-500/20"}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(fins.settlementAmount)}</td>
                  <td className="px-4 py-4 text-right text-gray-400">{formatCurrency(fins.estimatedCost)}</td>
                  <td className="px-4 py-4 text-right font-medium">
                    {order.status === "Cancelled" ? (
                       <span className="text-gray-500">-</span>
                    ) : fins.profit > 0 ? (
                      <span className="text-emerald-500">+{formatCurrency(fins.profit)}</span>
                    ) : fins.loss > 0 ? (
                      <span className="text-red-500">-{formatCurrency(fins.loss)}</span>
                    ) : (
                      <span className="text-gray-400">{formatCurrency(0)}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="border-t border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#171717] px-4 py-3 text-xs text-gray-500">
        Showing {orders.length} order{orders.length !== 1 ? "s" : ""}
      </div>
    </div>
  );
};

export default SettlementsTable;
