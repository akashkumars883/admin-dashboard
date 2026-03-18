"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DashboardPanel from "@/components/dashboard/DashboardPanel";
import { formatCurrency } from "@/data/orders";

const ProfitChart = ({ data }) => {
  return (
    <DashboardPanel
      title="Profit Overview"
      subtitle="Settlement, cost, and profit by month"
      className="h-full"
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={10}>
            <CartesianGrid stroke="#2c2c2c" vertical={false} />
            <XAxis dataKey="month" stroke="#8d8d8d" tickLine={false} axisLine={false} />
            <YAxis
              stroke="#8d8d8d"
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value / 1000}k`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#111111",
                border: "1px solid #2c2c2c",
                borderRadius: "14px",
                color: "#ffffff",
              }}
              formatter={(value) => [formatCurrency(Number(value)), undefined]}
            />
            <Legend />
            <Bar dataKey="settlement" name="Settlement" fill="#ffffff" radius={[8, 8, 0, 0]} />
            <Bar dataKey="cost" name="Cost" fill="#f97316" radius={[8, 8, 0, 0]} />`r`n            <Bar dataKey="profit" name="Profit" fill="#22c55e" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardPanel>
  );
};

export default ProfitChart;

