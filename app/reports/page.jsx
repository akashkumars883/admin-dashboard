"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import { useNotifications } from "@/components/providers/NotificationProvider";
import ReportTabs from "@/components/reports/ReportTabs";
import ReportDateFilter from "@/components/reports/ReportDateFilter";
import DynamicReportTable from "@/components/reports/DynamicReportTable";
import { formatCurrency, getOrderFinancials } from "@/data/orders";

const REPORT_TABS = [
  { id: "sales", label: "Sales & Revenue" },
  { id: "products", label: "Product Performance" },
  { id: "inventory", label: "Inventory Valuation" },
  { id: "marketplaces", label: "Marketplace Distribution" },
];

const ReportsPage = () => {
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settings, setSettings] = useState(null);
  const [activeTab, setActiveTab] = useState("sales");
  
  // Date filtering state setup (Default: All Time)
  const [startDate, setStartDate] = useState("2020-01-01");
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);

  const { addNotification } = useNotifications();

  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [ordersRes, inventoryRes, settingsRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/inventory", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);

      const ordersPayload = await ordersRes.json();
      const inventoryPayload = await inventoryRes.json();
      const settingsPayload = await settingsRes.json();

      if (!ordersRes.ok) throw new Error(ordersPayload.error || "Failed to fetch orders");
      if (!inventoryRes.ok) throw new Error(inventoryPayload.error || "Failed to fetch inventory");

      setOrders(ordersPayload.orders ?? []);
      setInventory(inventoryPayload.inventory ?? []);
      setSettings(settingsPayload.config ?? null);
    } catch (err) {
      setError(err.message || "Failed to fetch reporting data");
      addNotification({
        title: "Reporting data failed",
        message: err.message,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [addNotification]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDatePreset = (preset) => {
    const end = new Date();
    let start = new Date();

    if (preset === "7d") {
      start.setDate(end.getDate() - 7);
    } else if (preset === "30d") {
      start.setDate(end.getDate() - 30);
    } else if (preset === "month") {
      start = new Date(end.getFullYear(), end.getMonth(), 1);
    } else if (preset === "all") {
      start = new Date(2020, 0, 1); // Way back to fetch everything
    }

    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(end.toISOString().split("T")[0]);
  };

  // 1. Filter orders based on date range
  const dateFilteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const orderDate = order.date.split("T")[0];
      return orderDate >= startDate && orderDate <= endDate;
    });
  }, [orders, startDate, endDate]);

  // 2. Generate Sales Report Data
  const salesReportData = useMemo(() => {
    const grouped = dateFilteredOrders.reduce((acc, order) => {
      const date = order.date;
      if (!acc[date]) {
        acc[date] = { date, totalOrders: 0, unitsSold: 0, revenue: 0, estimatedCost: 0, profit: 0, loss: 0 };
      }

      const fins = getOrderFinancials(order, inventory, settings);
      acc[date].totalOrders += 1;
      acc[date].unitsSold += order.quantity;
      acc[date].revenue += fins.settlementAmount;
      acc[date].estimatedCost += fins.estimatedCost;
      acc[date].profit += fins.profit;
      acc[date].loss += fins.loss;
      
      return acc;
    }, {});

    return Object.values(grouped)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(row => ({
        ...row,
        netResult: row.profit - row.loss,
      }));
  }, [dateFilteredOrders, inventory]);

  const salesReportColumns = [
    { key: "date", label: "Date", bold: true },
    { key: "totalOrders", label: "Total Orders", type: "number" },
    { key: "unitsSold", label: "Units Sold", type: "number" },
    { key: "revenue", label: "Revenue", type: "currency", align: "right" },
    { key: "estimatedCost", label: "Est. Cost", type: "currency", align: "right" },
    { key: "netResult", label: "Net Profit / Loss", type: "currency", align: "right", bold: true },
  ];

  // 3. Generate Product Performance Report
  const productReportData = useMemo(() => {
    const grouped = dateFilteredOrders.reduce((acc, order) => {
      if (!acc[order.product]) {
        acc[order.product] = { name: order.product, totalOrders: 0, unitsSold: 0, revenue: 0, profit: 0 };
      }
      
      const fins = getOrderFinancials(order, inventory, settings);
      acc[order.product].totalOrders += 1;
      acc[order.product].unitsSold += order.quantity;
      acc[order.product].revenue += fins.settlementAmount;
      acc[order.product].profit += fins.profit;
      return acc;
    }, {});

    const totalRev = Object.values(grouped).reduce((sum, item) => sum + item.revenue, 0) || 1;

    return Object.values(grouped)
      .map(row => ({
        ...row,
        share: Math.round((row.revenue / totalRev) * 100),
        margin: row.revenue > 0 ? Math.round((row.profit / row.revenue) * 100) : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [dateFilteredOrders, inventory]);

  const productReportColumns = [
    { key: "name", label: "Product Name", bold: true },
    { key: "totalOrders", label: "Total Orders", type: "number" },
    { key: "unitsSold", label: "Units Sold", type: "number" },
    { key: "revenue", label: "Total Revenue", type: "currency", align: "right" },
    { key: "margin", label: "Est. Margin (%)", type: "percentage", align: "right" },
    { key: "share", label: "Revenue Share (%)", type: "percentage", align: "right" },
  ];

  // 4. Generate Inventory Valuation Report
  const inventoryReportData = useMemo(() => {
    return inventory.map(item => ({
      sku: item.sku || "-",
      name: item.name,
      category: item.category || "Uncategorized",
      availableStock: item.availableStock,
      costPrice: item.costPrice,
      valuation: item.availableStock * item.costPrice,
      status: item.status,
    })).sort((a, b) => b.valuation - a.valuation);
  }, [inventory]);

  const inventoryReportColumns = [
    { key: "sku", label: "SKU" },
    { key: "name", label: "Product Name", bold: true },
    { key: "category", label: "Category" },
    { key: "availableStock", label: "In Stock", type: "number" },
    { key: "costPrice", label: "Unit Cost", type: "currency", align: "right" },
    { key: "valuation", label: "Total Valuation", type: "currency", align: "right", bold: true },
    { key: "status", label: "Status" },
  ];

  // 5. Generate Marketplace Distribution
  const marketplaceReportData = useMemo(() => {
    const grouped = dateFilteredOrders.reduce((acc, order) => {
      const mp = order.marketplace || "Direct";
      if (!acc[mp]) acc[mp] = { marketplace: mp, totalOrders: 0, unitsSold: 0, revenue: 0 };
      
      const fins = getOrderFinancials(order, inventory, settings);
      acc[mp].totalOrders += 1;
      acc[mp].unitsSold += order.quantity;
      acc[mp].revenue += fins.settlementAmount;
      return acc;
    }, {});

    return Object.values(grouped).sort((a, b) => b.revenue - a.revenue);
  }, [dateFilteredOrders, inventory]);

  const marketplaceReportColumns = [
    { key: "marketplace", label: "Marketplace Platform", bold: true },
    { key: "totalOrders", label: "Total Orders", type: "number" },
    { key: "unitsSold", label: "Units Sold", type: "number" },
    { key: "revenue", label: "Total Revenue", type: "currency", align: "right", bold: true },
  ];

  // Render logic mapping
  const reportConfigs = {
    sales: { data: salesReportData, columns: salesReportColumns, showDates: true },
    products: { data: productReportData, columns: productReportColumns, showDates: true },
    inventory: { data: inventoryReportData, columns: inventoryReportColumns, showDates: false },
    marketplaces: { data: marketplaceReportData, columns: marketplaceReportColumns, showDates: true },
  };

  const activeConfig = reportConfigs[activeTab];

  const handleExportCSV = () => {
    const { data, columns } = activeConfig;
    if (!data || data.length === 0) return;

    const headers = columns.map(c => c.label).join(",");
    const rows = data.map(row => {
      return columns.map(col => {
        let val = row[col.key];
        // simple csv escaping
        if (typeof val === "string" && val.includes(",")) val = `"${val}"`;
        return val;
      }).join(",");
    }).join("\n");

    const csv = `${headers}\n${rows}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `report-${activeTab}-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    addNotification({
      title: "Report Exported",
      message: `Your ${REPORT_TABS.find(t => t.id === activeTab).label} report has been downloaded.`,
      type: "success",
    });
  };

  return (
    <div className="space-y-6 px-2 py-3">
      {/* Header section */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">Analytics</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">Business Reports</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-400">
              Generate, filter, and export detailed statements for your sales, inventory, and marketplaces.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={loading || activeConfig.data.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-200 dark:border-[#262626] pt-6 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="flex-1">
            <ReportTabs tabs={REPORT_TABS} activeTab={activeTab} onTabChange={setActiveTab} />
          </div>
          
          {activeConfig.showDates && (
            <div className="w-full xl:w-auto">
              <ReportDateFilter 
                startDate={startDate} 
                endDate={endDate} 
                onStartDateChange={setStartDate} 
                onEndDateChange={setEndDate}
                onPresetClick={handleDatePreset}
              />
            </div>
          )}
        </div>
      </section>

      {error ? (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </section>
      ) : null}

      {/* Main Table Content */}
      <section>
        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] shadow-lg">
            <p className="text-sm text-gray-400">Crunching report data...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <FileText className="h-5 w-5 text-gray-400" />
              <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                {REPORT_TABS.find(t => t.id === activeTab)?.label}
              </h2>
            </div>
            
            <DynamicReportTable 
              columns={activeConfig.columns} 
              data={activeConfig.data} 
              formatCurrency={formatCurrency}
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default ReportsPage;
