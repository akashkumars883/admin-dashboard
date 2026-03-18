"use client";

import React from "react";
import { BadgeIndianRupee, Boxes, PackageSearch, Warehouse } from "lucide-react";
import StatCard from "@/components/StatCard";
import { formatInventoryCurrency } from "@/data/inventory";

const InventoryStats = ({ summary }) => {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard name="Total Products" icon={Boxes} value={summary.totalProducts} />
      <StatCard name="Available Stock" icon={Warehouse} value={summary.totalAvailableStock} />
      <StatCard name="Total Stocked" icon={PackageSearch} value={summary.totalStockedUnits} />
      <StatCard name="Sold Stock" icon={PackageSearch} value={summary.totalSoldStock} />
      <StatCard name="Inventory Value" icon={BadgeIndianRupee} value={formatInventoryCurrency(summary.inventoryValue)} change={`${summary.criticalItems} critical alerts`} changeType="negative" />
    </div>
  );
};

export default InventoryStats;
