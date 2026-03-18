"use client";

import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import DashboardPanel from "@/components/dashboard/DashboardPanel";

const COLORS = ["#22c55e", "#f59e0b", "#3b82f6", "#ef4444"];

const OrderStatusPieChart = ({ data }) => {
  return (
    <DashboardPanel
      title="Order Status"
      subtitle="Live order mix for today"
      className="h-full"
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_180px]">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="status"
                innerRadius={65}
                outerRadius={95}
                paddingAngle={4}
              >
                {data.map((entry, index) => (
                  <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111111",
                  border: "1px solid #2c2c2c",
                  borderRadius: "14px",
                  color: "#ffffff",
                }}
                formatter={(value) => [`${value}%`, "Orders"]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="space-y-3">
          {data.map((item, index) => (
            <div
              key={item.status}
              className="rounded-xl border border-gray-200 dark:border-[#292929] bg-gray-50 dark:bg-[#181818] p-3"
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                />
                <span className="text-sm text-gray-300">{item.status}</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">{item.value}%</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardPanel>
  );
};

export default OrderStatusPieChart;
