"use client";

import React from "react";
import DashboardPanel from "@/components/dashboard/DashboardPanel";
import { formatInventoryDate } from "@/data/inventory";

const StockHistory = ({ entries }) => {
  return (
    <DashboardPanel title="Stock History" subtitle="Current inventory snapshots and latest CRM stock updates" className="h-full">
      <div className="space-y-3">
        {entries.map((entry) => (
          <div key={entry.id} className="rounded-xl border border-gray-200 dark:border-[#292929] bg-gray-50 dark:bg-[#181818] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{entry.product}</p>
                <p className="mt-1 text-sm text-gray-400">{entry.action} | {entry.note}</p>
              </div>
              <div className="text-right">
                <p className={`font-semibold ${entry.change >= 0 ? "text-emerald-400" : "text-red-400"}`}>{entry.change >= 0 ? `+${entry.change}` : entry.change} units</p>
                <p className="mt-1 text-xs text-gray-500">{entry.date ? formatInventoryDate(entry.date) : "Just now"}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </DashboardPanel>
  );
};

export default StockHistory;