"use client";

import React from "react";
import { AlertTriangle, CircleCheckBig, PackageX } from "lucide-react";
import DashboardPanel from "@/components/dashboard/DashboardPanel";

const ALERT_ICONS = {
  critical: PackageX,
  warning: AlertTriangle,
  stable: CircleCheckBig,
};

const ALERT_STYLES = {
  critical: "text-red-300 bg-red-500/15",
  warning: "text-amber-300 bg-amber-500/15",
  stable: "text-emerald-300 bg-emerald-500/15",
};

const InventoryAlerts = ({ alerts }) => {
  return (
    <DashboardPanel
      title="Inventory Alerts"
      subtitle="Products that need stock attention"
      className="h-full"
    >
      <div className="space-y-3">
        {alerts.map((alert) => {
          const Icon = ALERT_ICONS[alert.level] ?? AlertTriangle;

          return (
            <div
              key={alert.product}
              className="rounded-xl border border-gray-200 dark:border-[#292929] bg-gray-50 dark:bg-[#181818] px-4 py-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-xl p-2 ${ALERT_STYLES[alert.level] ?? "bg-zinc-700 text-zinc-200"}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{alert.product}</p>
                    <p className="text-sm text-gray-400">{alert.message}</p>
                  </div>
                </div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{alert.stockLeft} left</p>
              </div>
            </div>
          );
        })}
      </div>
    </DashboardPanel>
  );
};

export default InventoryAlerts;
