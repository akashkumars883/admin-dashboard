"use client";

import React from "react";

const ReportTabs = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onTabChange(tab.id)}
          className={`rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-200 ${
            activeTab === tab.id
              ? "bg-white text-black shadow-md"
              : "bg-[#2b2b2b] text-gray-400 hover:bg-[#3b3b3b] hover:text-gray-900 dark:text-white"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

export default ReportTabs;
