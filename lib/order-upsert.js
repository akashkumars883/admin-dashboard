import {
  fetchOrderByOrderIdAndProduct,
  isOrderStockReserved,
  normalizeOrderRow,
  ORDER_COLUMNS,
  ORDERS_SELECT,
} from "@/lib/orders-db";
import {
  applyInventorySaleForOrder,
  fetchInventoryProductByName,
  fetchInventoryProductBySku,
  restoreInventorySaleForOrder,
  syncInventorySoldStockWithOrders,
} from "@/lib/inventory-db";

export const hasInventoryProduct = (productName) =>
  String(productName ?? "").trim() !== "";

export const resolveImportedOrder = async (order) => {
  const normalizedSku = String(order?.sku ?? order?.skuId ?? "").trim();
  const normalizedProduct = String(order?.product ?? "").trim();

  const inventoryProduct =
    (normalizedSku ? await fetchInventoryProductBySku(normalizedSku) : null) ||
    (normalizedProduct ? await fetchInventoryProductByName(normalizedProduct) : null);

  if (!inventoryProduct) {
    return order;
  }

  return {
    ...order,
    product: inventoryProduct.name || normalizedProduct,
    skuId: order?.skuId || order?.sku || inventoryProduct.sku || "",
    price:
      Number.isFinite(Number(order?.price)) && Number(order.price) > 0
        ? Number(order.price)
        : Number(inventoryProduct.sellingPrice ?? 0),
    settlementAmount:
      Number.isFinite(Number(order?.settlementAmount)) && Number(order.settlementAmount) > 0
        ? Number(order.settlementAmount)
        : Number(inventoryProduct.sellingPrice ?? 0),
  };
};

export const createOrderWithInventory = async (supabase, payload) => {
  const { data, error } = await supabase
    .from("orders")
    .insert(payload)
    .select(ORDERS_SELECT)
    .single();

  if (error) {
    throw error;
  }

  try {
    if (
      isOrderStockReserved(payload.status) &&
      hasInventoryProduct(payload[ORDER_COLUMNS.productName])
    ) {
      await applyInventorySaleForOrder({
        productName: payload[ORDER_COLUMNS.productName],
        quantity: payload.quantity,
      });
    }

    if (hasInventoryProduct(payload[ORDER_COLUMNS.productName])) {
      await syncInventorySoldStockWithOrders([payload[ORDER_COLUMNS.productName]]);
    }
  } catch (inventoryError) {
    await supabase.from("orders").delete().eq("id", data.id);
    throw inventoryError;
  }

  return normalizeOrderRow(data);
};

const mergeOrderPayload = (existingOrder, incomingPayload) => ({
  ...incomingPayload,
  quantity: Number(incomingPayload.quantity ?? existingOrder.quantity ?? 1),
});

export const updateOrderWithInventory = async (supabase, existingOrder, payload) => {
  const nextQuantity = Number(payload.quantity ?? 0);
  const quantityDelta = nextQuantity - Number(existingOrder.quantity ?? 0);
  const currentReserved = isOrderStockReserved(existingOrder.status);
  const nextReserved = isOrderStockReserved(payload.status);
  const productName = payload[ORDER_COLUMNS.productName];

  if (hasInventoryProduct(productName)) {
    if (currentReserved && nextReserved && quantityDelta !== 0) {
      if (quantityDelta > 0) {
        await applyInventorySaleForOrder({
          productName,
          quantity: quantityDelta,
        });
      } else {
        await restoreInventorySaleForOrder({
          productName,
          quantity: Math.abs(quantityDelta),
        });
      }
    } else if (!currentReserved && nextReserved) {
      await applyInventorySaleForOrder({
        productName,
        quantity: nextQuantity,
      });
    } else if (currentReserved && !nextReserved) {
      await restoreInventorySaleForOrder({
        productName,
        quantity: Number(existingOrder.quantity ?? 0),
      });
    }
  }

  const { data, error } = await supabase
    .from("orders")
    .update(payload)
    .eq("id", existingOrder.dbId)
    .select(ORDERS_SELECT)
    .single();

  if (error) {
    throw error;
  }

  if (hasInventoryProduct(productName)) {
    await syncInventorySoldStockWithOrders([productName]);
  }

  return normalizeOrderRow(data);
};

export const createOrMergeOrderWithInventory = async (supabase, payload) => {
  const existingOrder = await fetchOrderByOrderIdAndProduct(
    payload[ORDER_COLUMNS.orderId],
    payload[ORDER_COLUMNS.productName]
  );

  if (!existingOrder) {
    return createOrderWithInventory(supabase, payload);
  }

  const mergedPayload = mergeOrderPayload(existingOrder, payload);
  return updateOrderWithInventory(supabase, existingOrder, mergedPayload);
};
