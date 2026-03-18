import { getSupabaseServerClient } from "@/lib/supabase-server";

export const INVENTORY_COLUMNS = {
  id: "id",
  productName: "product_name",
  sku: "sku",
  costPrice: "cost_price",
  sellingPrice: "selling_price",
  currentStock: "current_stock",
  soldStock: "sold_stock",
  lowStockThreshold: "low_stock_threshold",
  category: "category",
  location: "location",
  createdAt: "created_at",
};

const ORDER_PRODUCT_NAME_COLUMN = "product_name";
const ORDER_STATUS_COLUMN = "status";

export const INVENTORY_SELECT = `
  ${INVENTORY_COLUMNS.id},
  ${INVENTORY_COLUMNS.productName},
  ${INVENTORY_COLUMNS.sku},
  ${INVENTORY_COLUMNS.costPrice},
  ${INVENTORY_COLUMNS.sellingPrice},
  ${INVENTORY_COLUMNS.currentStock},
  ${INVENTORY_COLUMNS.soldStock},
  ${INVENTORY_COLUMNS.lowStockThreshold},
  ${INVENTORY_COLUMNS.category},
  ${INVENTORY_COLUMNS.location},
  ${INVENTORY_COLUMNS.createdAt}
`;

export const getAvailableStock = (currentStock, soldStock) =>
  Math.max(Number(currentStock ?? 0) - Number(soldStock ?? 0), 0);

export const getInventoryStatus = (availableStock, lowStockThreshold) => {
  if (availableStock <= Math.max(5, Math.floor(lowStockThreshold / 2))) {
    return "Critical";
  }

  if (availableStock <= lowStockThreshold) {
    return "Low Stock";
  }

  return "Healthy";
};

export const normalizeInventoryRow = (row) => {
  const totalStock = Number(row[INVENTORY_COLUMNS.currentStock] ?? 0);
  const soldStock = Number(row[INVENTORY_COLUMNS.soldStock] ?? 0);
  const availableStock = getAvailableStock(totalStock, soldStock);
  const lowStockThreshold = Number(row[INVENTORY_COLUMNS.lowStockThreshold] ?? 0);
  const sellingPrice = Number(row[INVENTORY_COLUMNS.sellingPrice] ?? 0);
  const costPrice = Number(row[INVENTORY_COLUMNS.costPrice] ?? 0);

  return {
    id: row[INVENTORY_COLUMNS.id],
    name: row[INVENTORY_COLUMNS.productName],
    sku: row[INVENTORY_COLUMNS.sku],
    costPrice,
    sellingPrice,
    totalStock,
    soldStock,
    availableStock,
    lowStockThreshold,
    category: row[INVENTORY_COLUMNS.category] || "Uncategorized",
    location: row[INVENTORY_COLUMNS.location] || "",
    createdAt: row[INVENTORY_COLUMNS.createdAt] ?? null,
    status: getInventoryStatus(availableStock, lowStockThreshold),
  };
};

export const toInventoryInsertPayload = (product) => ({
  [INVENTORY_COLUMNS.productName]: product.name,
  [INVENTORY_COLUMNS.sku]: product.sku,
  [INVENTORY_COLUMNS.costPrice]: product.costPrice,
  [INVENTORY_COLUMNS.sellingPrice]: product.sellingPrice,
  [INVENTORY_COLUMNS.currentStock]: product.currentStock,
  [INVENTORY_COLUMNS.soldStock]: product.soldStock,
  [INVENTORY_COLUMNS.lowStockThreshold]: product.lowStockThreshold,
  [INVENTORY_COLUMNS.category]: product.category || "Uncategorized",
  [INVENTORY_COLUMNS.location]: product.location || "",
});

const normalizeProductMatchValue = (value) =>
  String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const scoreInventoryNameMatch = (sourceName, candidateName) => {
  const normalizedSource = normalizeProductMatchValue(sourceName);
  const normalizedCandidate = normalizeProductMatchValue(candidateName);

  if (!normalizedSource || !normalizedCandidate) {
    return 0;
  }

  if (normalizedSource === normalizedCandidate) {
    return 4;
  }

  if (
    normalizedSource.startsWith(normalizedCandidate) ||
    normalizedCandidate.startsWith(normalizedSource)
  ) {
    return 3;
  }

  if (
    normalizedSource.includes(normalizedCandidate) ||
    normalizedCandidate.includes(normalizedSource)
  ) {
    return 2;
  }

  const sourceTokens = new Set(normalizedSource.split(" "));
  const candidateTokens = normalizedCandidate.split(" ");
  const overlap = candidateTokens.filter((token) => sourceTokens.has(token)).length;

  if (overlap >= Math.min(4, candidateTokens.length)) {
    return 1;
  }

  return 0;
};

const getReservedOrderQuantitiesByProduct = async (productNames) => {
  const normalizedNames = [...new Set(
    (productNames ?? [])
      .map((name) => String(name ?? "").trim())
      .filter(Boolean)
  )];

  if (normalizedNames.length === 0) {
    return {};
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("orders")
    .select(`${ORDER_PRODUCT_NAME_COLUMN}, quantity, ${ORDER_STATUS_COLUMN}`)
    .in(ORDER_PRODUCT_NAME_COLUMN, normalizedNames)
    .neq(ORDER_STATUS_COLUMN, "Cancelled");

  if (error) {
    throw error;
  }

  return (data ?? []).reduce((accumulator, row) => {
    const productName = String(row[ORDER_PRODUCT_NAME_COLUMN] ?? "").trim();

    if (!productName) {
      return accumulator;
    }

    accumulator[productName] = (accumulator[productName] ?? 0) + Number(row.quantity ?? 0);
    return accumulator;
  }, {});
};

export const syncInventorySoldStockWithOrders = async (productNames) => {
  const supabase = getSupabaseServerClient();
  const normalizedNames = [...new Set(
    (productNames ?? [])
      .map((name) => String(name ?? "").trim())
      .filter(Boolean)
  )];

  let inventoryQuery = supabase.from("inventory").select(INVENTORY_SELECT);

  if (normalizedNames.length > 0) {
    inventoryQuery = inventoryQuery.in(INVENTORY_COLUMNS.productName, normalizedNames);
  }

  const { data, error } = await inventoryQuery;

  if (error) {
    throw error;
  }

  const inventoryRows = data ?? [];
  const quantitiesByProduct = await getReservedOrderQuantitiesByProduct(
    inventoryRows.map((row) => row[INVENTORY_COLUMNS.productName])
  );

  const updatedRows = [];

  for (const row of inventoryRows) {
    const productName = String(row[INVENTORY_COLUMNS.productName] ?? "").trim();
    const expectedSoldStock = Number(quantitiesByProduct[productName] ?? 0);
    const currentSoldStock = Number(row[INVENTORY_COLUMNS.soldStock] ?? 0);

    if (currentSoldStock === expectedSoldStock) {
      updatedRows.push(row);
      continue;
    }

    const { data: updatedRow, error: updateError } = await supabase
      .from("inventory")
      .update({
        [INVENTORY_COLUMNS.soldStock]: expectedSoldStock,
      })
      .eq(INVENTORY_COLUMNS.id, row[INVENTORY_COLUMNS.id])
      .select(INVENTORY_SELECT)
      .single();

    if (updateError) {
      throw updateError;
    }

    updatedRows.push(updatedRow);
  }

  return updatedRows.map(normalizeInventoryRow);
};

export const fetchInventoryFromDatabase = async () => {
  const syncedRows = await syncInventorySoldStockWithOrders([]);

  return [...syncedRows].sort(
    (a, b) => (b.createdAt || "").localeCompare(a.createdAt || "") || b.id - a.id
  );
};

export const fetchInventoryProductByName = async (productName) => {
  const normalizedProductName = String(productName ?? "").trim();

  if (!normalizedProductName) {
    return null;
  }

  const [product] = await syncInventorySoldStockWithOrders([normalizedProductName]);

  if (product) {
    return product;
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase.from("inventory").select(INVENTORY_SELECT);

  if (error) {
    throw error;
  }

  const bestMatch = (data ?? [])
    .map((row) => ({
      row,
      score: scoreInventoryNameMatch(
        normalizedProductName,
        row[INVENTORY_COLUMNS.productName]
      ),
    }))
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score)[0];

  if (!bestMatch) {
    return null;
  }

  const [matchedProduct] = await syncInventorySoldStockWithOrders([
    bestMatch.row[INVENTORY_COLUMNS.productName],
  ]);

  return matchedProduct ?? normalizeInventoryRow(bestMatch.row);
};

export const fetchInventoryProductBySku = async (sku) => {
  const normalizedSku = String(sku ?? "").trim();

  if (!normalizedSku) {
    return null;
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("inventory")
    .select(INVENTORY_SELECT)
    .eq(INVENTORY_COLUMNS.sku, normalizedSku)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const [product] = await syncInventorySoldStockWithOrders([
    data[INVENTORY_COLUMNS.productName],
  ]);

  return product ?? normalizeInventoryRow(data);
};

export const adjustInventorySaleForOrder = async ({ productName, quantityDelta }) => {
  const safeQuantityDelta = Number(quantityDelta ?? 0);

  if (!Number.isFinite(safeQuantityDelta) || safeQuantityDelta === 0) {
    throw new Error("Inventory quantity adjustment must be a non-zero number");
  }

  const product = await fetchInventoryProductByName(productName);

  if (!product) {
    throw new Error(`Inventory product "${productName}" was not found`);
  }

  const nextSoldStock = product.soldStock + safeQuantityDelta;

  if (nextSoldStock < 0) {
    throw new Error(`Cannot reduce sold stock below zero for ${product.name}`);
  }

  if (nextSoldStock > product.totalStock) {
    throw new Error(
      `Not enough stock for ${product.name}. Available: ${product.availableStock}, requested: ${safeQuantityDelta}`
    );
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("inventory")
    .update({
      [INVENTORY_COLUMNS.soldStock]: nextSoldStock,
    })
    .eq(INVENTORY_COLUMNS.id, product.id)
    .select(INVENTORY_SELECT)
    .single();

  if (error) {
    throw error;
  }

  return normalizeInventoryRow(data);
};

export const applyInventorySaleForOrder = async ({ productName, quantity }) => {
  const safeQuantity = Number(quantity ?? 0);

  if (!Number.isFinite(safeQuantity) || safeQuantity <= 0) {
    throw new Error("Order quantity must be greater than zero");
  }

  return adjustInventorySaleForOrder({
    productName,
    quantityDelta: safeQuantity,
  });
};

export const restoreInventorySaleForOrder = async ({ productName, quantity }) => {
  const safeQuantity = Number(quantity ?? 0);

  if (!Number.isFinite(safeQuantity) || safeQuantity <= 0) {
    throw new Error("Order quantity must be greater than zero");
  }

  return adjustInventorySaleForOrder({
    productName,
    quantityDelta: -safeQuantity,
  });
};
