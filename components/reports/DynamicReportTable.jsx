"use client";

import React from "react";

const DynamicReportTable = ({ columns, data, formatCurrency }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#1a1a1a]">
        <p className="text-sm text-gray-500">No data available for this report criteria.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] shadow-lg">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#171717] text-xs uppercase tracking-wider text-gray-400">
              {columns.map((col, index) => (
                <th key={col.key} className={`px-4 py-3 font-medium ${index === 0 ? "rounded-tl-2xl" : ""} ${index === columns.length - 1 ? "rounded-tr-2xl" : ""} ${col.align === "right" ? "text-right" : ""}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262626]">
            {data.map((row, rowIndex) => (
              <tr key={rowIndex} className="text-sm transition-colors hover:bg-gray-50 dark:hover:bg-[#202020]">
                {columns.map((col, colIndex) => {
                  let cellValue = row[col.key];
                  
                  // Apply formatting based on column type
                  if (col.type === "currency" && formatCurrency) {
                    cellValue = formatCurrency(cellValue);
                  } else if (col.type === "percentage" && cellValue !== null && cellValue !== undefined) {
                    cellValue = `${cellValue}%`;
                  } else if (col.type === "number" && cellValue !== null && cellValue !== undefined) {
                      cellValue = new Intl.NumberFormat("en-IN").format(cellValue);
                  } else if (cellValue === null || cellValue === undefined) {
                    cellValue = "-";
                  }

                  return (
                    <td key={`${rowIndex}-${col.key}`} className={`px-4 py-3 text-gray-300 ${col.align === "right" ? "text-right" : ""} ${col.bold ? "font-medium text-gray-900 dark:text-white" : ""}`}>
                      {cellValue}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#171717] px-4 py-3 text-xs text-gray-500">
        Showing {data.length} row{data.length !== 1 ? "s" : ""}
      </div>
    </div>
  );
};

export default DynamicReportTable;
