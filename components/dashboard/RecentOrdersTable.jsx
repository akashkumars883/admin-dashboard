"use client";

import React from "react";
import DashboardPanel from "@/components/dashboard/DashboardPanel";

const STATUS_STYLES = {
  Delivered: "bg-green-500/15 text-green-300",
  Processing: "bg-blue-500/15 text-blue-300",
  Pending: "bg-amber-500/15 text-amber-300",
  Shipped: "bg-violet-500/15 text-violet-300",
  Cancelled: "bg-red-500/15 text-red-300",
};

const RecentOrdersTable = ({ orders }) => {
  return (
    <DashboardPanel
      title="Recent Orders"
      subtitle="Newest transactions across the store"
      className="h-full"
    >
      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-2">
          <thead>
            <tr className="text-left text-xs uppercase tracking-[0.18em] text-gray-500">
              <th className="px-3 py-2 font-medium">Order</th>
              <th className="px-3 py-2 font-medium">Customer</th>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Amount</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className="rounded-2xl bg-gray-50 dark:bg-[#171717] text-sm text-gray-600 dark:text-gray-200">
                <td className="rounded-l-2xl px-3 py-3 font-medium text-gray-900 dark:text-white">{order.id}</td>
                <td className="px-3 py-3">{order.customer}</td>
                <td className="px-3 py-3 text-gray-400">{order.date}</td>
                <td className="px-3 py-3">{order.amount}</td>
                <td className="rounded-r-2xl px-3 py-3">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                      STATUS_STYLES[order.status] ?? "bg-zinc-700 text-zinc-200"
                    }`}
                  >
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardPanel>
  );
};

export default RecentOrdersTable;
