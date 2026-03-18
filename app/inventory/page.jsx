"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Filter, Plus, Search } from "lucide-react";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { supabase } from "@/lib/supabase";
import AddProductModal from "@/components/inventory/AddProductModal";
import InventoryStats from "@/components/inventory/InventoryStats";
import InventoryTable from "@/components/inventory/InventoryTable";
import LowStockAlerts from "@/components/inventory/LowStockAlerts";
import StockHistory from "@/components/inventory/StockHistory";
import {
  formatInventoryCurrency,
  getInventorySnapshots,
  getInventorySummary,
  getLowStockAlerts,
  INVENTORY_STATUSES,
} from "@/data/inventory";

const PAGE_SIZE = 6;

const InventoryPage = () => {
  const [products, setProducts] = useState([]);
  const [stockHistory, setStockHistory] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { addNotification } = useNotifications();

  const loadInventory = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      setError("");
      const response = await fetch("/api/inventory", { cache: "no-store" });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Failed to fetch inventory");
      }

      const nextProducts = payload.inventory ?? [];
      setProducts(nextProducts);
      setStockHistory(getInventorySnapshots(nextProducts));
    } catch (fetchError) {
      addNotification({
        title: "Inventory sync failed",
        message: fetchError.message || "Failed to fetch inventory",
        type: "error",
        source: "inventory",
        link: "/inventory",
      });
      setError(fetchError.message || "Failed to fetch inventory");
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [addNotification]);

  useEffect(() => {
    loadInventory();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("inventory-live-updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "inventory" },
        () => {
          loadInventory({ silent: true });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (loading || products.length === 0) {
      return;
    }

    const lowStockProducts = products.filter((product) => product.status !== "Healthy");

    lowStockProducts.forEach((product) => {
      addNotification({
        title: product.status === "Critical" ? "Critical stock alert" : "Low stock alert",
        message: `${product.name} has ${product.availableStock} units left.`,
        type: product.status === "Critical" ? "error" : "warning",
        source: "inventory",
        link: "/inventory",
        dedupeKey: `inventory-alert-${product.id}`,
        showToast: false,
      });
    });
  }, [addNotification, loading, products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "All Statuses" || product.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [products, searchTerm, statusFilter]);

  const summary = useMemo(() => getInventorySummary(products), [products]);
  const alerts = useMemo(() => getLowStockAlerts(products), [products]);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice((safeCurrentPage - 1) * PAGE_SIZE, safeCurrentPage * PAGE_SIZE);
  const visibleStart = filteredProducts.length === 0 ? 0 : (safeCurrentPage - 1) * PAGE_SIZE + 1;
  const visibleEnd = filteredProducts.length === 0 ? 0 : Math.min(safeCurrentPage * PAGE_SIZE, filteredProducts.length);

  const resetPagination = () => setCurrentPage(1);

  const handleAddProduct = async (product) => {
    try {
      setError("");
      
      const method = product.id ? "PATCH" : "POST";
      const body = product.id ? { ...product, isFullEdit: true } : product;

      const response = await fetch("/api/inventory", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || `Failed to ${product.id ? "update" : "save"} inventory item`);
      }

      setProducts((prev) => {
        if (product.id) {
          return prev.map((p) => p.id === product.id ? payload.product : p);
        }
        return [payload.product, ...prev];
      });
      
      setStockHistory((prev) => [
        {
          id: `${product.id ? "update" : "create"}-${payload.product.id}-${Date.now()}`,
          product: payload.product.name,
          action: product.id ? "Updated product details" : "Created product",
          change: payload.product.availableStock,
          note: `Stocked ${payload.product.totalStock}, sold ${payload.product.soldStock}, available ${payload.product.availableStock}`,
          date: payload.product.createdAt,
        },
        ...prev,
      ].slice(0, 12));
      resetPagination();
      addNotification({
        title: "Product added",
        message: `${payload.product.name} was added to inventory with ${payload.product.availableStock} available units.`,
        type: "success",
        source: "inventory",
        link: "/inventory",
      });
    } catch (saveError) {
      addNotification({
        title: "Product save failed",
        message: saveError.message || `Failed to ${product.id ? "update" : "save"} inventory item`,
        type: "error",
        source: "inventory",
        link: "/inventory",
      });
      setError(saveError.message || `Failed to ${product.id ? "update" : "save"} inventory item`);
      throw saveError;
    }
  };

  const handleEditProduct = (product) => {
    setProductToEdit(product);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setProductToEdit(null);
  };

  const parseCSV = (csvText) => {
    const lines = csvText.trim().split("\n");
    if (lines.length < 2) return [];

    const headers = lines[0].toLowerCase().split(",").map(h => h.trim());
    
    return lines.slice(1).map(line => {
      // Basic CSV line parse handling quotes
      const values = [];
      let inQuotes = false;
      let currentValue = "";
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(currentValue.trim());
          currentValue = "";
        } else {
          currentValue += char;
        }
      }
      values.push(currentValue.trim());

      const getHeaderIdx = (aliases) => headers.findIndex(h => aliases.includes(h));
      
      const nameIdx = getHeaderIdx(["product_name", "name", "title"]);
      const skuIdx = getHeaderIdx(["sku", "item_code"]);
      const catIdx = getHeaderIdx(["category", "type"]);
      const locIdx = getHeaderIdx(["location", "bin"]);
      const costIdx = getHeaderIdx(["cost_price", "cost"]);
      const sellIdx = getHeaderIdx(["selling_price", "price"]);
      const stockIdx = getHeaderIdx(["total_stock", "stock", "qty", "quantity"]);
      const thresholdIdx = getHeaderIdx(["low_stock_threshold", "threshold", "minimum"]);

      if (nameIdx === -1) return null; // Name is required

      return {
        name: values[nameIdx] || "Unnamed Product",
        sku: skuIdx !== -1 ? values[skuIdx] || "" : "",
        category: catIdx !== -1 ? values[catIdx] || "Uncategorized" : "Uncategorized",
        location: locIdx !== -1 ? values[locIdx] || "" : "",
        costPrice: costIdx !== -1 ? Number(values[costIdx]) || 0 : 0,
        sellingPrice: sellIdx !== -1 ? Number(values[sellIdx]) || 0 : 0,
        currentStock: stockIdx !== -1 ? Number(values[stockIdx]) || 0 : 0,
        soldStock: 0,
        lowStockThreshold: thresholdIdx !== -1 ? Number(values[thresholdIdx]) || 10 : 10,
      };
    }).filter(Boolean);
  };

  const handleImportCSV = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setLoading(true);
      setError("");
      
      const text = await file.text();
      const productsToImport = parseCSV(text);

      if (productsToImport.length === 0) {
        throw new Error("No valid products found in CSV. Please ensure you have a 'product_name' column header.");
      }

      let successCount = 0;
      let failCount = 0;

      for (const product of productsToImport) {
        try {
          const response = await fetch("/api/inventory", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(product),
          });
          
          if (response.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch (e) {
          failCount++;
        }
      }

      addNotification({
        title: "Import Complete",
        message: `Successfully imported ${successCount} products. ${failCount > 0 ? `${failCount} failed.` : ''}`,
        type: failCount > 0 ? "warning" : "success",
        source: "inventory",
        link: "/inventory",
      });

      // Reload fresh data from server
      await loadInventory();

    } catch (importError) {
      setError(importError.message || "Failed to parse and import CSV file.");
      addNotification({
        title: "Import Failed",
        message: importError.message || "Failed to process CSV file",
        type: "error",
        source: "inventory",
        link: "/inventory",
      });
    } finally {
      setLoading(false);
      // Reset input so the same file can be selected again if needed
      if (document.getElementById("csv-import-input")) {
        document.getElementById("csv-import-input").value = "";
      }
    }
  };

  const handleStockChange = async (productId, delta) => {
    const currentProduct = products.find((product) => product.id === productId);

    if (!currentProduct) {
      return;
    }

    const nextTotalStock = delta > 0 ? currentProduct.totalStock + delta : currentProduct.totalStock;
    const nextSoldStock =
      delta < 0
        ? Math.min(currentProduct.totalStock, currentProduct.soldStock + Math.abs(delta))
        : currentProduct.soldStock;

    if (delta < 0 && currentProduct.availableStock === 0) {
      return;
    }

    try {
      setError("");
      const response = await fetch("/api/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: productId,
          currentStock: nextTotalStock,
          soldStock: nextSoldStock,
        }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Failed to update inventory");
      }

      setProducts((prev) => prev.map((product) => (product.id === productId ? payload.product : product)));
      setStockHistory((prev) => [
        {
          id: `update-${Date.now()}-${productId}`,
          product: payload.product.name,
          action: delta > 0 ? "Stock increased" : "Stock sold",
          change: delta > 0 ? delta : -Math.abs(delta),
          note: `Stocked ${payload.product.totalStock}, sold ${payload.product.soldStock}, available ${payload.product.availableStock}`,
          date: payload.product.createdAt,
        },
        ...prev,
      ].slice(0, 12));

      if (payload.product.status !== "Healthy") {
        addNotification({
          title: payload.product.status === "Critical" ? "Critical stock alert" : "Low stock alert",
          message: `${payload.product.name} has ${payload.product.availableStock} units left after the latest update.`,
          type: payload.product.status === "Critical" ? "error" : "warning",
          source: "inventory",
          link: "/inventory",
          dedupeKey: `inventory-alert-${payload.product.id}`,
        });
      } else if (currentProduct.status !== "Healthy") {
        addNotification({
          title: "Stock recovered",
          message: `${payload.product.name} is back to a healthy stock level.`,
          type: "success",
          source: "inventory",
          link: "/inventory",
          dedupeKey: `inventory-alert-${payload.product.id}`,
        });
      } else {
        addNotification({
          title: delta > 0 ? "Inventory restocked" : "Inventory updated",
          message:
            delta > 0
              ? `${payload.product.name} was restocked by ${delta} units.`
              : `${Math.abs(delta)} unit${Math.abs(delta) > 1 ? "s were" : " was"} recorded as sold for ${payload.product.name}.`,
          type: "success",
          source: "inventory",
          link: "/inventory",
        });
      }
    } catch (updateError) {
      addNotification({
        title: "Inventory update failed",
        message: updateError.message || "Failed to update inventory",
        type: "error",
        source: "inventory",
        link: "/inventory",
      });
      setError(updateError.message || "Failed to update inventory");
    }
  };

  const handleToggleSelect = (productId) => {
    setSelectedIds((prev) => (prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]));
  };

  const handleToggleSelectAll = () => {
    if (paginatedProducts.every((product) => selectedIds.includes(product.id))) {
      setSelectedIds((prev) => prev.filter((id) => !paginatedProducts.some((product) => product.id === id)));
      return;
    }

    setSelectedIds((prev) => [...new Set([...prev, ...paginatedProducts.map((product) => product.id)])]);
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) {
      return;
    }

    try {
      setError("");
      const response = await fetch("/api/inventory", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Failed to delete inventory items");
      }

      setProducts(payload.inventory ?? []);
      setStockHistory(getInventorySnapshots(payload.inventory ?? []));
      setSelectedIds([]);
      resetPagination();
      addNotification({
        title: "Inventory deleted",
        message: `${selectedIds.length} product${selectedIds.length > 1 ? "s were" : " was"} removed from inventory.`,
        type: "warning",
        source: "inventory",
        link: "/inventory",
      });
    } catch (deleteError) {
      addNotification({
        title: "Delete failed",
        message: deleteError.message || "Failed to delete inventory items",
        type: "error",
        source: "inventory",
        link: "/inventory",
      });
      setError(deleteError.message || "Failed to delete inventory items");
    }
  };

  const handleExport = () => {
    const rows = filteredProducts.map((product) => [
      product.id,
      product.name,
      product.sku,
      product.category,
      product.location,
      product.costPrice,
      product.sellingPrice,
      product.totalStock,
      product.soldStock,
      product.availableStock,
      product.lowStockThreshold,
      product.createdAt,
    ].join(","));

    const csv = [
      "id,product_name,sku,category,location,cost_price,selling_price,total_stock,sold_stock,available_stock,low_stock_threshold,created_at",
      ...rows,
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "inventory-export.csv";
    link.click();
    URL.revokeObjectURL(url);
    addNotification({
      title: "Inventory exported",
      message: `${filteredProducts.length} products were exported from inventory.`,
      type: "info",
      source: "inventory",
      link: "/inventory",
    });
  };

  return (
    <div className="space-y-6 px-2 py-3">
      <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-gray-500">Inventory</p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900 dark:text-white">Inventory Management</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-400">Manage products, categories, locations, and pricing.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white">
              <Download className="h-4 w-4 rotate-180" />
              Import CSV
              <input
                id="csv-import-input"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleImportCSV}
              />
            </label>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-[#2b2b2b] px-4 py-3 text-sm text-gray-300 transition hover:bg-[#202020] hover:text-gray-900 dark:text-white"><Download className="h-4 w-4" />Export CSV</button>
            <button type="button" onClick={() => { setProductToEdit(null); setModalOpen(true); }} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-black transition hover:bg-gray-200"><Plus className="h-4 w-4" />Add Product</button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.6fr)]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <input value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); resetPagination(); }} placeholder="Search by product name or SKU" className="w-full rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-3 pl-11 pr-4 text-gray-900 dark:text-white outline-none transition focus:border-white/50" />
          </label>
          <label className="relative block">
            <Filter className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); resetPagination(); }} className="w-full appearance-none rounded-xl border border-gray-200 dark:border-[#2b2b2b] bg-gray-50 dark:bg-[#111111] py-3 pl-11 pr-4 text-gray-900 dark:text-white outline-none transition focus:border-white/50">
              {INVENTORY_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {error ? <section className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</section> : null}
      {loading ? <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] px-4 py-12 text-center text-sm text-gray-400 shadow-lg">Loading inventory from Supabase...</section> : null}
      {!loading ? <InventoryStats summary={summary} /> : null}
      {!loading ? <InventoryTable products={paginatedProducts} selectedIds={selectedIds} onToggleSelect={handleToggleSelect} onToggleSelectAll={handleToggleSelectAll} onDeleteSelected={handleDeleteSelected} onExport={handleExport} onStockChange={handleStockChange} onEditProduct={handleEditProduct} /> : null}
      {!loading ? <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.95fr_1.05fr]"><LowStockAlerts alerts={alerts} /><StockHistory entries={stockHistory} /></div> : null}
      {!loading ? (
        <section className="rounded-2xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#1b1b1b] p-5 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-400">Showing {visibleStart} - {visibleEnd} of {filteredProducts.length} products with visible inventory value {formatInventoryCurrency(filteredProducts.reduce((sum, product) => sum + product.availableStock * product.costPrice, 0))}</p>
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

      <AddProductModal open={modalOpen} onClose={handleCloseModal} onSubmit={handleAddProduct} initialProduct={productToEdit} />
    </div>
  );
};

export default InventoryPage;



