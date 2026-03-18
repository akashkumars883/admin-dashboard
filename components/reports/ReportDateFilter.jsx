"use client";

import React from "react";
import { Calendar } from "lucide-react";

const ReportDateFilter = ({ startDate, endDate, onStartDateChange, onEndDateChange, onPresetClick }) => {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-gray-500">Start Date</span>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-2.5 pl-10 pr-4 text-sm text-gray-900 dark:text-white outline-none transition focus:border-white/50 min-w-[160px]"
            />
          </div>
        </label>
        
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-gray-500">End Date</span>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-2.5 pl-10 pr-4 text-sm text-gray-900 dark:text-white outline-none transition focus:border-white/50 min-w-[160px]"
            />
          </div>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => onPresetClick("7d")} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-1.5 text-xs text-gray-400 hover:bg-[#202020] hover:text-gray-900 dark:text-white transition">Last 7 Days</button>
        <button onClick={() => onPresetClick("30d")} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-1.5 text-xs text-gray-400 hover:bg-[#202020] hover:text-gray-900 dark:text-white transition">Last 30 Days</button>
        <button onClick={() => onPresetClick("month")} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-1.5 text-xs text-gray-400 hover:bg-[#202020] hover:text-gray-900 dark:text-white transition">This Month</button>
        <button onClick={() => onPresetClick("all")} className="rounded-lg border border-gray-200 dark:border-[#2b2b2b] px-3 py-1.5 text-xs text-gray-400 hover:bg-[#202020] hover:text-gray-900 dark:text-white transition">All Time</button>
      </div>
    </div>
  );
};

export default ReportDateFilter;
