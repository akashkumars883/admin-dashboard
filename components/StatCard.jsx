"use client";

import React from "react";
import { motion } from "framer-motion";

const StatCard = ({ name, icon: Icon, value, change, changeType = "neutral" }) => {
  const changeColorClass = {
    positive: "text-emerald-500 dark:text-emerald-400",
    negative: "text-red-500 dark:text-red-400",
    neutral: "text-gray-500 dark:text-gray-400",
  };

  return (
    <motion.div
      whileHover={{ y: -5, boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)" }}
      className="overflow-hidden rounded-2xl border border-gray-200 dark:border-[#1f1f1f] bg-white dark:bg-[#1e1e1e] px-4 py-6 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-600 dark:text-gray-400">{name}</p>
          <p className="mt-2 truncate text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          {change ? (
            <p className={`mt-2 truncate text-sm ${changeColorClass[changeType] ?? changeColorClass.neutral}`}>
              {change}
            </p>
          ) : null}
        </div>
        <div className="mr-4 shrink-0">
          <div className="rounded-2xl bg-gray-100 dark:bg-white/10 p-3">
            <Icon className="h-8 w-8 text-gray-700 dark:text-white" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default StatCard;
