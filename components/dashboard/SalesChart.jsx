"use client";

import React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DashboardPanel from "@/components/dashboard/DashboardPanel";
import { formatCurrency } from "@/data/orders";

const SalesChart = ({ data }) => {
  return (
    <DashboardPanel
      title="Sales Trend"
      subtitle="Daily order volume and settlement trend"
      className="h-full"
    >
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke="#2c2c2c" strokeDasharray="3 3" />
            <XAxis dataKey="day" stroke="#8d8d8d" tickLine={false} axisLine={false} />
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
              formatter={(value, name) => {
                if (name === "sales") {
                  return [formatCurrency(Number(value)), "Settlement"];
                }

                return [value.toLocaleString(), "Orders"];
              }}
            />
            <Line
              type="monotone"
              dataKey="sales"
              stroke="#f8fafc"
              strokeWidth={3}
              dot={{ r: 4, strokeWidth: 2, fill: "#0f0f0f" }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="orders"
              stroke="#f97316"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </DashboardPanel>
  );
};

export default SalesChart;

