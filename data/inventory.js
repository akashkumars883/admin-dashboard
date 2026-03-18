export const INVENTORY_STATUSES = ["All Statuses", "Healthy", "Low Stock", "Critical"];

export const formatInventoryCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export const formatInventoryDate = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

export const getInventorySummary = (products) => {
  const totalProducts = products.length;
  const totalStockedUnits = products.reduce((sum, product) => sum + product.totalStock, 0);
  const totalAvailableStock = products.reduce((sum, product) => sum + product.availableStock, 0);
  const totalSoldStock = products.reduce((sum, product) => sum + product.soldStock, 0);
  const lowStockItems = products.filter((product) => product.status === "Low Stock").length;
  const criticalItems = products.filter((product) => product.status === "Critical").length;
  const inventoryValue = products.reduce(
    (sum, product) => sum + product.availableStock * product.costPrice,
    0
  );

  return {
    totalProducts,
    totalStockedUnits,
    totalAvailableStock,
    totalSoldStock,
    lowStockItems,
    criticalItems,
    inventoryValue,
  };
};

export const getLowStockAlerts = (products) =>
  products
    .filter((product) => product.status !== "Healthy")
    .sort((a, b) => a.availableStock - b.availableStock)
    .slice(0, 5)
    .map((product) => ({
      id: product.id,
      name: product.name,
      status: product.status,
      stock: product.availableStock,
      reorderLevel: product.lowStockThreshold,
      soldStock: product.soldStock,
      totalStock: product.totalStock,
    }));

export const getInventorySnapshots = (products, limit = 6) =>
  [...products]
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || "") || b.id - a.id)
    .slice(0, limit)
    .map((product) => ({
      id: product.id,
      product: product.name,
      action: "Database snapshot",
      change: product.availableStock,
      note: `Stocked ${product.totalStock}, sold ${product.soldStock}, available ${product.availableStock}`,
      date: product.createdAt,
    }));