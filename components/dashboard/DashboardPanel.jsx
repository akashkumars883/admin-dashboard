"use client";

import React from "react";

const DashboardPanel = ({ title, subtitle, action, children, className = "" }) => {
  return (
    <section
      className={`rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg ${className}`}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-gray-400">{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  );
};

export default DashboardPanel;
