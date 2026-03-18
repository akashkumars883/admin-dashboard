"use client";

import React from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import DashboardPanel from "@/components/dashboard/DashboardPanel";

const ICONS = {
  credited: ArrowDownLeft,
  pending: Wallet,
  deductions: ArrowUpRight,
};

const SettlementSummary = ({ items }) => {
  return (
    <DashboardPanel
      title="Settlement Summary"
      subtitle="Current payout breakdown"
      className="h-full"
    >
      <div className="space-y-3">
        {items.map((item) => {
          const Icon = ICONS[item.key] ?? Wallet;

          return (
            <div
              key={item.key}
              className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-[#292929] bg-gray-50 dark:bg-[#181818] px-4 py-4"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-gray-100 dark:bg-white/10 p-3">
                  <Icon className="h-5 w-5 text-gray-900 dark:text-white" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">{item.label}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">{item.amount}</p>
                </div>
              </div>
              <span className="text-sm text-gray-400">{item.note}</span>
            </div>
          );
        })}
      </div>
    </DashboardPanel>
  );
};

export default SettlementSummary;
