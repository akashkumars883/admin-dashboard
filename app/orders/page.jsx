"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import { Download, Filter, Plus, Search, Upload } from "lucide-react";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { parseOrderImportFile } from "@/lib/order-import";
import { supabase } from "@/lib/supabase";
import AddOrderModal from "@/components/orders/AddOrderModal";
import OrderStats from "@/components/orders/OrderStats";
import OrdersTable from "@/components/orders/OrdersTable";
import {
  filterOrdersByMonth,
  formatCurrency,
  formatMonthLabel,
  getAvailableMonths,
  getOrderFinancials,
  getOrderStats,
  getSettlementAmount,
  ORDER_STATUSES,
} from "@/data/orders";

const PAGE_SIZE = 6;
const ORDER_CSV_HEADER_ALIASES = {
  id: ["order_id", "order id", "id"],
  product: ["product_name", "product name", "product"],
  productTitle: ["product_title", "product title", "title"],
  sku: ["sku", "seller_sku", "seller sku"],
  skuId: ["sku_id", "sku id", "sku"],
  deliveryTrackingId: [
    "delivery_tracking_id",
    "delivery tracking id",
    "tracking_id",
    "tracking id",
  ],
  returnId: ["return_id", "return id"],
  quantity: ["quantity", "qty"],
  price: ["selling_price", "selling price", "price", "amount"],
  settlementAmount: ["settlement_amount", "settlement amount"],
  marketplace: ["marketplace", "platform", "channel"],
  status: ["status", "order_status", "order status"],
  orderItemStatus: ["order_item_status", "order item status"],
  date: ["order_date", "order date", "date"],
};

const getCsvValue = (row, aliases) => {
  const entries = Object.entries(row ?? {});

  for (const alias of aliases) {
    const match = entries.find(([key]) => key?.trim().toLowerCase() === alias);

    if (match && `${match[1] ?? ""}`.trim() !== "") {
      return match[1];
    }
  }

  return "";
};

const normalizeImportedOrder = (row, index) => {
  const rawId = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.id)}`.trim();
  const rawProduct = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.product)}`.trim();
  const rawProductTitle = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.productTitle)}`.trim();
  const rawSku = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.sku)}`.trim();
  const rawSkuId = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.skuId)}`.trim();
  const rawDeliveryTrackingId = `${getCsvValue(
    row,
    ORDER_CSV_HEADER_ALIASES.deliveryTrackingId
  )}`.trim();
  const rawReturnId = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.returnId)}`.trim();
  const rawQuantity = Number(getCsvValue(row, ORDER_CSV_HEADER_ALIASES.quantity));
  const rawPrice = Number(getCsvValue(row, ORDER_CSV_HEADER_ALIASES.price));
  const rawSettlementAmount = getCsvValue(row, ORDER_CSV_HEADER_ALIASES.settlementAmount);
  const rawMarketplace = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.marketplace)}`.trim();
  const rawStatus = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.status)}`.trim();
  const rawOrderItemStatus = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.orderItemStatus)}`.trim();
  const rawDate = `${getCsvValue(row, ORDER_CSV_HEADER_ALIASES.date)}`.trim();
  const productName = rawProduct || rawProductTitle;

  const normalizedPrice = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
  const statusSource = rawStatus || rawOrderItemStatus;
  const upperStatus = statusSource.toUpperCase();
  const mappedStatus =
    {
      APPROVED: "Pending",
      PENDING: "Pending",
      ON_HOLD: "Pending",
      READY_TO_SHIP: "Processing",
      READY_FOR_DISPATCH: "Processing",
      PROCESSING: "Processing",
      SHIPPED: "Shipped",
      DELIVERED: "Delivered",
      CANCELLED: "Cancelled",
      CANCELED: "Cancelled",
    }[upperStatus] ?? statusSource;

  const normalizedStatus = ORDER_STATUSES.includes(mappedStatus) ? mappedStatus : "Pending";
  const normalizedDate =
    rawDate && !Number.isNaN(new Date(rawDate).getTime())
      ? new Date(rawDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

  return {
    id: rawId || `ORD-CSV-${Date.now()}-${index + 1}`,
    product: productName.replace(/^"+|"+$/g, ""),
    sku: rawSku,
    skuId: rawSkuId || rawSku,
    deliveryTrackingId: rawDeliveryTrackingId,
    returnId: rawReturnId,
    quantity: Number.isFinite(rawQuantity) && rawQuantity > 0 ? Math.round(rawQuantity) : 1,
    price: normalizedPrice,
    settlementAmount:
      rawSettlementAmount === "" || rawSettlementAmount == null
        ? normalizedPrice
        : Number.isFinite(Number(rawSettlementAmount))
          ? Number(rawSettlementAmount)
          : normalizedPrice,
    marketplace: rawMarketplace || "Direct",
    status: normalizedStatus,
    date: normalizedDate,
  };
};

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [marketplaceFilter, setMarketplaceFilter] = useState("All");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const { addNotification } = useNotifications();

  const loadOrders = useCallback(async ({ silent = false } = {}) => {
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
      const payload = await ordersResponse.json();
      const inventoryPayload = await inventoryResponse.json();
      const settingsPayload = await settingsResponse.json();

      if (!ordersResponse.ok) {
        throw new Error(payload.error || "Failed to fetch orders");
      }

      if (!inventoryResponse.ok) {
        throw new Error(inventoryPayload.error || "Failed to fetch inventory");
      }

      const nextOrders = payload.orders ?? [];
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
      addNotification({
        title: "Orders sync failed",
        message: fetchError.message || "Failed to fetch orders",
        type: "error",
        source: "orders",
        link: "/orders",
      });
      setError(fetchError.message || "Failed to fetch orders");
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [addNotification]);

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("orders-live-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          loadOrders({ silent: true });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory" },
        () => {
          loadOrders({ silent: true });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const availableMonths = useMemo(() => getAvailableMonths(orders), [orders]);
  const monthOrders = useMemo(() => filterOrdersByMonth(orders, selectedMonth), [orders, selectedMonth]);

  const filteredOrders = useMemo(() => {
    return monthOrders.filter((order) => {
      const matchesSearch =
        order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.product.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "All" || order.status === statusFilter;
      const matchesMarketplace = marketplaceFilter === "All" || (order.marketplace || "Direct") === marketplaceFilter;

      return matchesSearch && matchesStatus && matchesMarketplace;
    });
  }, [monthOrders, searchTerm, statusFilter, marketplaceFilter]);

  const stats = useMemo(() => getOrderStats(monthOrders, inventory, settings), [monthOrders, inventory, settings]);
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safeCurrentPage - 1) * PAGE_SIZE,
    safeCurrentPage * PAGE_SIZE
  );

  const resetPagination = () => setCurrentPage(1);

  const handleAddOrder = (newOrder) => {
    return (async () => {
      try {
        setError("");
        const response = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newOrder),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || "Failed to save order");
        }

        setOrders((prev) => [payload.order, ...prev]);
        setSelectedMonth((prev) => prev === "all" ? prev : prev);
        resetPagination();
        addNotification({
          title: "Order created",
          message: `${payload.order.product} was added with order ID ${payload.order.id}.`,
          type: "success",
          source: "orders",
          link: `/orders/${payload.order.id}`,
        });
      } catch (saveError) {
        addNotification({
          title: "Order create failed",
          message: saveError.message || "Failed to save order",
          type: "error",
          source: "orders",
          link: "/orders",
        });
        setError(saveError.message || "Failed to save order");
        throw saveError;
      }
    })();
  };

  const handleEditOrder = (orderToEdit) => {
    return (async () => {
      try {
        setError("");
        const response = await fetch(`/api/orders/${encodeURIComponent(editingOrder.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderToEdit),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || "Failed to update order");
        }

        setOrders((prev) =>
          prev.map((order) => (order.id === editingOrder.id ? payload.order : order))
        );
        setEditingOrder(null);
        addNotification({
          title: "Order updated",
          message: `${payload.order.id} was updated successfully.`,
          type: "success",
          source: "orders",
          link: `/orders/${payload.order.id}`,
        });
      } catch (updateError) {
        addNotification({
          title: "Order update failed",
          message: updateError.message || "Failed to update order",
          type: "error",
          source: "orders",
          link: "/orders",
        });
        setError(updateError.message || "Failed to update order");
        throw updateError;
      }
    })();
  };

  const handleStatusChange = (orderId, nextStatus) => {
    return (async () => {
      try {
        setError("");
        const response = await fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderIds: [orderId], status: nextStatus }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || "Failed to update order status");
        }

        setOrders(payload.orders ?? []);
        addNotification({
          title: "Order status updated",
          message: `${orderId} is now marked as ${nextStatus}.`,
          type: "success",
          source: "orders",
          link: `/orders/${orderId}`,
        });
      } catch (updateError) {
        addNotification({
          title: "Status update failed",
          message: updateError.message || "Failed to update order status",
          type: "error",
          source: "orders",
          link: "/orders",
        });
        setError(updateError.message || "Failed to update order status");
      }
    })();
  };

  const handleToggleSelect = (orderId) => {
    setSelectedIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleToggleSelectAll = () => {
    if (paginatedOrders.every((order) => selectedIds.includes(order.id))) {
      setSelectedIds((prev) =>
        prev.filter((id) => !paginatedOrders.some((order) => order.id === id))
      );
      return;
    }

    setSelectedIds((prev) => [
      ...new Set([...prev, ...paginatedOrders.map((order) => order.id)]),
    ]);
  };

  const handleBulkStatusChange = (status) => {
    if (selectedIds.length === 0) {
      return;
    }

    return (async () => {
      try {
        setError("");
        const response = await fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderIds: selectedIds, status }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || "Failed to update selected orders");
        }

        setOrders(payload.orders ?? []);
        setSelectedIds([]);
        addNotification({
          title: "Bulk status update completed",
          message: `${selectedIds.length} orders were updated to ${status}.`,
          type: "success",
          source: "orders",
          link: "/orders",
        });
      } catch (updateError) {
        addNotification({
          title: "Bulk update failed",
          message: updateError.message || "Failed to update selected orders",
          type: "error",
          source: "orders",
          link: "/orders",
        });
        setError(updateError.message || "Failed to update selected orders");
      }
    })();
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) {
      return;
    }

    return (async () => {
      try {
        setError("");
        const response = await fetch("/api/orders", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderIds: selectedIds }),
        });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload.error || "Failed to delete selected orders");
        }

        setOrders(payload.orders ?? []);
        setSelectedIds([]);
        resetPagination();
        addNotification({
          title: "Orders deleted",
          message: `${selectedIds.length} selected orders were removed from the CRM.`,
          type: "warning",
          source: "orders",
          link: "/orders",
        });
      } catch (deleteError) {
        addNotification({
          title: "Delete failed",
          message: deleteError.message || "Failed to delete selected orders",
          type: "error",
          source: "orders",
          link: "/orders",
        });
        setError(deleteError.message || "Failed to delete selected orders");
      }
    })();
  };

  const handleExport = () => {
    const rows = filteredOrders.map((order) =>
      [
        order.id,
        order.product,
        order.deliveryTrackingId ?? "",
        order.returnId ?? "",
        order.skuId ?? "",
        order.quantity,
        order.price,
        getSettlementAmount(order),
        order.marketplace || "Direct",
        order.status,
        order.date,
      ].join(",")
    );
    const csv = [
      "order_id,product_name,delivery_tracking_id,return_id,sku_id,quantity,selling_price,settlement_amount,marketplace,status,order_date",
      ...rows,
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    addNotification({
      title: "Orders exported",
      message: `${filteredOrders.length} orders were exported for ${selectedMonth === "all" ? "all months" : formatMonthLabel(selectedMonth)}.`,
      type: "info",
      source: "orders",
      link: "/orders",
    });
  };

  const handleImportCsv = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      setImporting(true);
      setError("");

      const parsedFile = await parseOrderImportFile(file);
      const rows =
        parsedFile.type === "csv"
          ? await new Promise((resolve, reject) => {
              Papa.parse(parsedFile.text, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => resolve(results.data ?? []),
                error: reject,
              });
            })
          : parsedFile.rows ?? [];

      if (rows.length === 0) {
        throw new Error("The uploaded file does not contain any order rows");
      }

      const ordersToImport = rows.map((row, index) => normalizeImportedOrder(row, index));
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orders: ordersToImport }),
      });
      const payload = await response.json();

      if (!response.ok) {
          throw new Error(payload.error || "Failed to import orders file");
      }

      setOrders(payload.orders ?? []);
      resetPagination();

      if (payload.failedCount > 0) {
        const firstError = payload.errors?.[0];
        addNotification({
          title: "Orders imported with some errors",
          message: `${payload.importedCount} orders were imported. ${payload.failedCount} rows failed.${firstError ? ` Row ${firstError.row}: ${firstError.message}` : ""}`,
          type: "warning",
          source: "orders",
          link: "/orders",
        });
      } else {
        addNotification({
          title: "Orders import completed",
          message: `${payload.importedCount} orders were imported into the CRM.`,
          type: "success",
          source: "orders",
          link: "/orders",
        });
      }
    } catch (importError) {
      addNotification({
        title: "Orders import failed",
        message: importError.message || "Failed to import orders file",
        type: "error",
        source: "orders",
        link: "/orders",
      });
      setError(importError.message || "Failed to import orders file");
    } finally {
      event.target.value = "";
      setImporting(false);
    }
  };

  const visibleStart = filteredOrders.length === 0 ? 0 : (safeCurrentPage - 1) * PAGE_SIZE + 1;
  const visibleEnd = filteredOrders.length === 0 ? 0 : Math.min(safeCurrentPage * PAGE_SIZE, filteredOrders.length);

  return (
    <div className="space-y-6 px-2 py-3">
      <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">Orders</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">Monthly Order Management</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-400">
              This view focuses on one month at a time so the CRM stays monthly-first.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
              <Upload className="h-4 w-4" />
              {importing ? "Importing..." : "Upload CSV/XLSX"}
              <input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={handleImportCsv} className="hidden" disabled={importing} />
            </label>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
              <Download className="h-4 w-4" />
              Export Orders
            </button>
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-200">
              <Plus className="h-4 w-4" />
              Add Order
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)_minmax(0,0.6fr)]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); resetPagination(); }} placeholder="Search by order ID or product name" className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-3 pl-11 pr-4 text-gray-900 dark:text-white outline-none transition focus:border-white/50" />
          </label>
          <label className="block">
            <select value={selectedMonth} onChange={(event) => { setSelectedMonth(event.target.value); resetPagination(); }} className="w-full appearance-none rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] px-4 py-3 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              {availableMonths.map((month) => (
                <option key={month} value={month}>{formatMonthLabel(month)}</option>
              ))}
            </select>
          </label>
          <label className="relative block">
            <Filter className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <select value={marketplaceFilter} onChange={(event) => { setMarketplaceFilter(event.target.value); resetPagination(); }} className="w-full appearance-none rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-3 pl-11 pr-4 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              <option value="All">All Marketplaces</option>
              <option value="Direct">Direct</option>
              <option value="Amazon">Amazon</option>
              <option value="Flipkart">Flipkart</option>
              <option value="Meesho">Meesho</option>
            </select>
          </label>
          <label className="relative block">
            <Filter className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); resetPagination(); }} className="w-full appearance-none rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-3 pl-11 pr-4 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              <option value="All">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {error ? <section className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</section> : null}
      {loading ? <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] px-4 py-12 text-center text-sm text-gray-400 shadow-lg">Loading monthly orders from Supabase...</section> : null}
      {!loading ? <OrderStats stats={stats} /> : null}
      {!loading ? <OrdersTable inventory={inventory} orders={paginatedOrders} selectedIds={selectedIds} onToggleSelect={handleToggleSelect} onToggleSelectAll={handleToggleSelectAll} onStatusChange={handleStatusChange} onDeleteSelected={handleDeleteSelected} onBulkStatusChange={handleBulkStatusChange} onExport={handleExport} onEditOrder={setEditingOrder} /> : null}
      {!loading ? (
        <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-400">
              Showing {visibleStart} - {visibleEnd} of {filteredOrders.length} orders for {selectedMonth !== "all" ? formatMonthLabel(selectedMonth) : "all months"} with total visible settlement {formatCurrency(filteredOrders.reduce((sum, order) => sum + getOrderFinancials(order, inventory, settings).settlementAmount, 0))}
            </p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={safeCurrentPage === 1} onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))} className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
              {Array.from({ length: totalPages }, (_, index) => (
                <button key={index + 1} type="button" onClick={() => setCurrentPage(index + 1)} className={`h-10 w-10 rounded-xl text-sm transition ${safeCurrentPage === index + 1 ? "bg-white font-semibold text-black" : "border border-gray-200 dark:border-[#2b2b2b] text-gray-300 hover:bg-[#202020] hover:text-gray-900 dark:text-white"}`}>{index + 1}</button>
              ))}
              <button type="button" disabled={safeCurrentPage === totalPages} onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))} className="rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-2 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white disabled:cursor-not-allowed disabled:opacity-40">Next</button>
            </div>
          </div>
        </section>
      ) : null}

      <AddOrderModal key={modalOpen ? "add-order-open" : "add-order-closed"} open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={handleAddOrder} />
      <AddOrderModal
        key={editingOrder?.dbId ?? editingOrder?.id ?? "edit-order"}
        open={Boolean(editingOrder)}
        onClose={() => setEditingOrder(null)}
        onSubmit={handleEditOrder}
        initialValues={editingOrder}
        title="Edit Order"
        description="Update the order details and save the changes to the orders table."
        submitLabel="Update Order"
      />
    </div>
  );
};

export default OrdersPage;







