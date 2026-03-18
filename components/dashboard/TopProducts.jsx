"use client";

import React from "react";
import DashboardPanel from "@/components/dashboard/DashboardPanel";

const TopProducts = ({ products }) => {
  return (
    <DashboardPanel
      title="Top Products"
      subtitle="Highest performers by revenue this week"
      className="h-full"
    >
      <div className="space-y-3">
        {products.map((product, index) => (
          <div
            key={product.name}
            className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-[#292929] bg-gray-50 dark:bg-[#181818] px-4 py-3"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10 text-sm font-semibold text-gray-900 dark:text-white">
                {index + 1}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-900 dark:text-white">{product.name}</p>
                <p className="truncate text-sm text-gray-400">{product.units} units sold</p>
              </div>
            </div>
            <div className="shrink-0 pl-3 text-right">
              <p className="font-semibold text-gray-900 dark:text-white">{product.revenue}</p>
              <p className="text-sm text-emerald-400">{product.growth}</p>
            </div>
          </div>
        ))}
      </div>
    </DashboardPanel>
  );
};

export default TopProducts;
