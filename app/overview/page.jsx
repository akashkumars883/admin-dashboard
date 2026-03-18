"use client";
import StatCard from "@/components/StatCard";
import InventoryAlerts from "@/components/dashboard/InventoryAlerts";
import OrderStatusPieChart from "@/components/dashboard/OrderStatusPieChart";
import ProfitChart from "@/components/dashboard/ProfitChart";
import RecentOrdersTable from "@/components/dashboard/RecentOrdersTable";
import SalesChart from "@/components/dashboard/SalesChart";
import SettlementSummary from "@/components/dashboard/SettlementSummary";
import TopProducts from "@/components/dashboard/TopProducts";
import { supabase } from "@/lib/supabase";
import {
  BadgeIndianRupee,
  Ban,
  PackageCheck,
  ShoppingBag,
  ShoppingBasket,
  Truck,
  Boxes,
  Scale,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  filterOrdersByMonth,
  formatCurrency,
  formatMonthLabel,
  getAvailableMonths,
  getDashboardMetrics,
  getMonthlyRevenueTrend,
  getOrderStatusData,
  getRecentOrders,
  getSalesTrendData,
  getSettlementItems,
  getTopProducts,
} from "@/data/orders";
import { getLowStockAlerts } from "@/data/inventory";

const getSalutation = (t) => {
  const currentHour = new Date().getHours();

  if (currentHour < 12) return t("goodMorning");
  if (currentHour < 17) return t("goodAfternoon");
  if (currentHour < 21) return t("goodEvening");
  return t("goodNight");
};

const mapInventoryAlertsForDashboard = (alerts) =>
  alerts.map((alert) => ({
    product: alert.name,
    stockLeft: alert.stock,
    level: alert.status === "Critical" ? "critical" : alert.status === "Low Stock" ? "warning" : "stable",
    message: `Threshold ${alert.reorderLevel}, sold ${alert.soldStock}`,
  }));

const Overviewpage = () => {
  const t = useTranslations("Overview");
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [error, setError] = useState("");
  const salutation = getSalutation(t);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      setError("");

      const [ordersResponse, inventoryResponse, settingsResponse] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/inventory", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);

      const ordersPayload = await ordersResponse.json();
      const inventoryPayload = await inventoryResponse.json();
      const settingsPayload = await settingsResponse.json();

      if (!ordersResponse.ok) {
        throw new Error(ordersPayload.error || t("ordersError"));
      }

      if (!inventoryResponse.ok) {
        throw new Error(inventoryPayload.error || t("inventoryError"));
      }

      const nextOrders = ordersPayload.orders ?? [];
      const months = getAvailableMonths(nextOrders);
      setOrders(nextOrders);
      setInventory(inventoryPayload.inventory ?? []);
      setSettings(settingsPayload.config ?? null);
      setSelectedMonth((prev) => {
        if (prev === "all") {
          return prev;
        }

        return months.includes(prev) ? prev : months[0] ?? "all";
      });
    } catch (fetchError) {
      setError(fetchError.message || t("ordersError"));
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [t]);

  useEffect(() => {
    const channel = supabase
      .channel("overview-live-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          loadData({ silent: true });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory" },
        () => {
          loadData({ silent: true });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const availableMonths = useMemo(() => getAvailableMonths(orders), [orders]);
  const monthlyOrders = useMemo(() => filterOrdersByMonth(orders, selectedMonth), [orders, selectedMonth]);
  const metrics = useMemo(() => getDashboardMetrics(monthlyOrders, inventory, settings), [monthlyOrders, inventory, settings]);
  const salesTrendData = useMemo(() => getSalesTrendData(monthlyOrders, inventory, settings), [monthlyOrders, inventory, settings]);
  const revenueTrendData = useMemo(() => getMonthlyRevenueTrend(orders, inventory, 6, settings), [orders, inventory, settings]);
  const orderStatusData = useMemo(() => getOrderStatusData(monthlyOrders), [monthlyOrders]);
  const recentOrders = useMemo(() => getRecentOrders(monthlyOrders), [monthlyOrders]);
  const topProducts = useMemo(() => getTopProducts(monthlyOrders, inventory, 4, settings), [monthlyOrders, inventory, settings]);
  const settlementItems = useMemo(() => getSettlementItems(monthlyOrders, inventory, settings), [monthlyOrders, inventory, settings]);
  const inventoryAlerts = useMemo(() => mapInventoryAlertsForDashboard(getLowStockAlerts(inventory)), [inventory]);

  return (
    <div className="relative z-10 flex-1 overflow-auto">
      <main className="mx-auto max-w-8xl px-2 py-2 lg:px-2">
        <motion.section className="mb-6 rounded-md bg-white dark:bg-[#1b1b1b] px-4 py-5 shadow-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white sm:text-3xl">{salutation}, {t("owner")}</h2>
              <p className="mt-2 max-w-2xl text-sm text-gray-400 sm:text-base">
                {t("summary", {
                  month: selectedMonth !== "all" ? formatMonthLabel(selectedMonth) : t("allMonths"),
                })}
              </p>
            </div>
            <div className="w-full lg:w-64">
              <label className="mb-2 block text-sm text-gray-400">{t("monthLabel")}</label>
              <select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
                {availableMonths.map((month) => (
                  <option key={month} value={month}>{formatMonthLabel(month)}</option>
                ))}
              </select>
            </div>
          </div>
        </motion.section>

        {error ? <section className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</section> : null}
        {loading ? <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] px-4 py-12 text-center text-sm text-gray-400 shadow-lg">{t("loading")}</section> : null}

        {!loading ? (
          <motion.div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
            <StatCard name="Monthly Orders" icon={ShoppingBag} value={metrics.totalOrders} change={`${metrics.totalUnits} units this month`} changeType="neutral" />
            <StatCard name="Monthly Settlement" icon={BadgeIndianRupee} value={formatCurrency(metrics.totalRevenue)} change={`${formatCurrency(metrics.averageOrderValue)} avg settlement/order`} changeType="positive" />
            <StatCard name="Open Orders" icon={ShoppingBasket} value={metrics.pendingOrders} change={`${formatCurrency(metrics.todayRevenue)} on latest day`} changeType="neutral" />
            <StatCard name="Delivered Orders" icon={Truck} value={metrics.deliveredOrders} change={`${metrics.fulfillmentRate}% fulfillment rate`} changeType="positive" />
            <StatCard name="Cancelled Orders" icon={Ban} value={metrics.cancelledOrders} change={`${metrics.returnRate}% cancellation rate`} changeType="negative" />
            <StatCard name="Estimated Profit" icon={PackageCheck} value={formatCurrency(metrics.totalProfit)} change={`${formatCurrency(metrics.totalLoss)} current loss`} changeType="neutral" />
            <StatCard name="Total Units" icon={Boxes} value={metrics.totalUnits} change="Exact monthly quantity" changeType="neutral" />
            <StatCard name="Average Order Value" icon={Scale} value={formatCurrency(metrics.averageOrderValue)} change="Monthly settlement divided by monthly orders" changeType="neutral" />
          </motion.div>
        ) : null}

        {!loading ? <div className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-2"><SalesChart data={salesTrendData} /><ProfitChart data={revenueTrendData} /></div> : null}
        {!loading ? <div className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-[1.5fr_1fr]"><RecentOrdersTable orders={recentOrders} /><OrderStatusPieChart data={orderStatusData} /></div> : null}
        {!loading ? <div className="grid grid-cols-1 gap-5 lg:grid-cols-3"><TopProducts products={topProducts} /><SettlementSummary items={settlementItems} /><InventoryAlerts alerts={inventoryAlerts} /></div> : null}
      </main>
    </div>
  );
};

export default Overviewpage;




