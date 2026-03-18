"use client";

import React from "react";
import DashboardPanel from "@/components/dashboard/DashboardPanel";

const ALERT_STYLES = {
  "Low Stock": "bg-amber-500/15 text-amber-300",
  Critical: "bg-red-500/15 text-red-300",
};

const LowStockAlerts = ({ alerts }) => {
  return (
    <DashboardPanel title="Low Stock Alerts" subtitle="Exact products below threshold in the inventory table" className="h-full">
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div key={alert.id} className="rounded-xl border border-gray-200 dark:border-[#292929] bg-gray-50 dark:bg-[#181818] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{alert.name}</p>
                <p className="mt-1 text-sm text-gray-400">Current stock {alert.stock}, sold stock {alert.soldStock}, threshold {alert.reorderLevel}</p>
              </div>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${ALERT_STYLES[alert.status] ?? "bg-zinc-700 text-zinc-200"}`}>{alert.status}</span>
            </div>
          </div>
        ))}
      </div>
    </DashboardPanel>
  );
};

export default LowStockAlerts;