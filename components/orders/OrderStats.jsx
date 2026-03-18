"use client";

import React from "react";
import { BadgeIndianRupee, Ban, PackageCheck, PackageOpen, ShoppingBag } from "lucide-react";
import StatCard from "@/components/StatCard";
import { formatCurrency } from "@/data/orders";

const OrderStats = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard name="Total Orders" icon={ShoppingBag} value={stats.totalOrders} />
      <StatCard
        name="Settlement"
        icon={BadgeIndianRupee}
        value={formatCurrency(stats.totalRevenue)}
      />
      <StatCard name="Open Orders" icon={PackageOpen} value={stats.pendingOrders} />
      <StatCard name="Delivered" icon={PackageCheck} value={stats.deliveredOrders} />
      <StatCard name="Cancelled" icon={Ban} value={stats.cancelledOrders} />
      <StatCard name="Profit" icon={BadgeIndianRupee} value={formatCurrency(stats.totalProfit)} />
    </div>
  );
};

export default OrderStats;

