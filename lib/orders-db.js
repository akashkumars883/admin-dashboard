import { getSupabaseServerClient } from "@/lib/supabase-server";

export const ORDER_COLUMNS = {
  orderId: "order_id",
  productName: "product_name",
  deliveryTrackingId: "delivery_tracking_id",
  returnId: "return_id",
  skuId: "sku_id",
  sellingPrice: "selling_price",
  settlementAmount: "settlement_amount",
  marketplace: "marketplace",
  orderDate: "order_date",
  createdAt: "created_at",
};

export const ORDERS_SELECT = `
  id,
  ${ORDER_COLUMNS.orderId},
  ${ORDER_COLUMNS.productName},
  ${ORDER_COLUMNS.deliveryTrackingId},
  ${ORDER_COLUMNS.returnId},
  ${ORDER_COLUMNS.skuId},
  quantity,
  ${ORDER_COLUMNS.sellingPrice},
  ${ORDER_COLUMNS.settlementAmount},
  ${ORDER_COLUMNS.marketplace},
  status,
  ${ORDER_COLUMNS.orderDate},
  ${ORDER_COLUMNS.createdAt}
`;

export const isOrderStockReserved = (status) => status !== "Cancelled";

export const normalizeOrderRow = (row) => ({
  dbId: row.id,
  id: row[ORDER_COLUMNS.orderId] ?? row["order id"],
  product: row[ORDER_COLUMNS.productName] ?? row["product name"],
  deliveryTrackingId:
    row[ORDER_COLUMNS.deliveryTrackingId] ?? row["delivery tracking id"] ?? "",
  returnId: row[ORDER_COLUMNS.returnId] ?? row["return id"] ?? "",
  skuId: row[ORDER_COLUMNS.skuId] ?? row["sku id"] ?? "",
  quantity: Number(row.quantity ?? 0),
  price: Number(row[ORDER_COLUMNS.sellingPrice] ?? row["selling price"] ?? 0),
  settlementAmount: Number(
    row[ORDER_COLUMNS.settlementAmount] ??
      row["settlement amount"] ??
      row[ORDER_COLUMNS.sellingPrice] ??
      row["selling price"] ??
      0
  ),
  marketplace: row[ORDER_COLUMNS.marketplace] ?? row.marketplace ?? "Direct",
  status: row.status ?? "Pending",
  date: row[ORDER_COLUMNS.orderDate] ?? row["order date"],
  createdAt: row[ORDER_COLUMNS.createdAt] ?? row["created at"] ?? null,
});

export const toInsertPayload = (order) => ({
  [ORDER_COLUMNS.orderId]: order.id,
  [ORDER_COLUMNS.productName]: order.product,
  [ORDER_COLUMNS.deliveryTrackingId]: order.deliveryTrackingId || null,
  [ORDER_COLUMNS.returnId]: order.returnId || null,
  [ORDER_COLUMNS.skuId]: order.skuId || null,
  quantity: order.quantity,
  [ORDER_COLUMNS.sellingPrice]: order.price,
  [ORDER_COLUMNS.settlementAmount]: Number(order.settlementAmount ?? order.price ?? 0),
  [ORDER_COLUMNS.marketplace]: order.marketplace || "Direct",
  status: order.status,
  [ORDER_COLUMNS.orderDate]: order.date,
});

export const fetchOrdersFromDatabase = async () => {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDERS_SELECT)
    .order(ORDER_COLUMNS.orderDate, { ascending: false })
    .order(ORDER_COLUMNS.createdAt, { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map(normalizeOrderRow);
};

export const fetchOrdersByOrderIds = async (orderIds) => {
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return [];
  }

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDERS_SELECT)
    .in(ORDER_COLUMNS.orderId, orderIds);

  if (error) {
    throw error;
  }

  return (data ?? []).map(normalizeOrderRow);
};

export const fetchOrderByOrderId = async (orderId) => {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDERS_SELECT)
    .eq(ORDER_COLUMNS.orderId, orderId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? normalizeOrderRow(data) : null;
};

export const fetchOrderByOrderIdAndProduct = async (orderId, productName) => {
  const normalizedOrderId = String(orderId ?? "").trim();
  const normalizedProductName = String(productName ?? "").trim();

  if (!normalizedOrderId) {
    return null;
  }

  const supabase = getSupabaseServerClient();
  let query = supabase
    .from("orders")
    .select(ORDERS_SELECT)
    .eq(ORDER_COLUMNS.orderId, normalizedOrderId);

  if (normalizedProductName) {
    query = query.eq(ORDER_COLUMNS.productName, normalizedProductName);
  } else {
    query = query.or(
      `${ORDER_COLUMNS.productName}.is.null,${ORDER_COLUMNS.productName}.eq.`
    );
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    throw error;
  }

  return data ? normalizeOrderRow(data) : null;
};
