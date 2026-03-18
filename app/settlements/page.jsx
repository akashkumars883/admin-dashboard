"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Wallet } from "lucide-react";
import { useNotifications } from "@/components/providers/NotificationProvider";
import ReportDateFilter from "@/components/reports/ReportDateFilter";
import SettlementsTable from "@/components/settlements/SettlementsTable";
import SettlementSummary from "@/components/dashboard/SettlementSummary";
import { getSettlementItems, getOrderFinancials } from "@/data/orders";

const SettlementsPage = () => {
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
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
      setError(err.message || "Failed to fetch settlement data");
      addNotification({
        title: "Settlement sync failed",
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
      start = new Date(2020, 0, 1);
    }

    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(end.toISOString().split("T")[0]);
  };

  // Filter orders by date range and sort DESC by date
  const dateFilteredOrders = useMemo(() => {
    return orders
      .filter((order) => {
        const orderDate = order.date.split("T")[0];
        return orderDate >= startDate && orderDate <= endDate;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [orders, startDate, endDate]);

  // Settlement Cards
  const settlementItems = useMemo(() => getSettlementItems(dateFilteredOrders, inventory, settings), [dateFilteredOrders, inventory, settings]);

  // CSV Export logic
  const handleExportCSV = () => {
    if (!dateFilteredOrders || dateFilteredOrders.length === 0) return;

    const headers = "Order ID,Date,Marketplace,Status,Settlement Amount,Estimated Cost,Net Result";
    
    const rows = dateFilteredOrders.map(order => {
      const fins = getOrderFinancials(order, inventory, settings);
      const net = order.status === "Cancelled" ? 0 : fins.profit - fins.loss;

      return [
        order.id,
        order.date.split("T")[0],
        order.marketplace || "Direct",
        order.status,
        fins.settlementAmount,
        fins.estimatedCost,
        net
      ].join(",");
    }).join("\n");

    const csv = `${headers}\n${rows}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `settlements-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    
    addNotification({
      title: "Settlements Exported",
      message: "Your settlement data has been successfully downloaded.",
      type: "success",
    });
  };

  return (
    <div className="space-y-6 px-2 py-3">
      {/* Header section */}
      <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">Finance</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">Settlements</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-400">
              Track your exact payouts, pending balances, and deducted costs for every order.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={loading || dateFilteredOrders.length === 0}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-200 dark:border-[#262626] pt-6 flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="flex items-center gap-2 px-1">
            <Wallet className="h-5 w-5 text-emerald-500" />
            <span className="font-medium text-gray-900 dark:text-white">Ledger Filters</span>
          </div>
          
          <div className="w-full xl:w-auto">
            <ReportDateFilter 
              startDate={startDate} 
              endDate={endDate} 
              onStartDateChange={setStartDate} 
              onEndDateChange={setEndDate}
              onPresetClick={handleDatePreset}
            />
          </div>
        </div>
      </section>

      {error ? (
        <section className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </section>
      ) : null}

      {!loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
           <SettlementSummary items={settlementItems} />
        </div>
      ) : null}

      {/* Main Table Content */}
      <section>
        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] shadow-lg">
            <p className="text-sm text-gray-400">Synchronizing ledger...</p>
          </div>
        ) : (
          <SettlementsTable orders={dateFilteredOrders} inventory={inventory} settings={settings} />
        )}
      </section>
    </div>
  );
};

export default SettlementsPage;
