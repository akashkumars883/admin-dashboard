import { NextResponse } from "next/server";
import {
  fetchOrderByOrderId,
  normalizeOrderRow,
  ORDER_COLUMNS,
  ORDERS_SELECT,
  toInsertPayload,
} from "@/lib/orders-db";
import {
  applyInventorySaleForOrder,
  restoreInventorySaleForOrder,
  syncInventorySoldStockWithOrders,
} from "@/lib/inventory-db";
import { getSupabaseServerClient } from "@/lib/supabase-server";

const hasInventoryProduct = (productName) => String(productName ?? "").trim() !== "";
const isOrderStockReserved = (status) => status !== "Cancelled";

export async function GET(_request, { params }) {
  try {
    const { orderId } = await params;
    const order = await fetchOrderByOrderId(orderId);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch order" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const { orderId } = await params;
    const existingOrder = await fetchOrderByOrderId(orderId);

    if (!existingOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json();
    const nextOrder = {
      ...existingOrder,
      ...body,
      quantity: Number(body.quantity ?? existingOrder.quantity ?? 1),
      price: Number(body.price ?? existingOrder.price ?? 0),
      settlementAmount: Number(
        body.settlementAmount ?? existingOrder.settlementAmount ?? body.price ?? existingOrder.price ?? 0
      ),
      date: body.date ?? existingOrder.date,
      status: body.status ?? existingOrder.status,
      product: body.product ?? existingOrder.product,
      deliveryTrackingId: body.deliveryTrackingId ?? existingOrder.deliveryTrackingId,
      returnId: body.returnId ?? existingOrder.returnId,
      skuId: body.skuId ?? existingOrder.skuId,
    };

    const currentReserved = isOrderStockReserved(existingOrder.status);
    const nextReserved = isOrderStockReserved(nextOrder.status);
    const currentProduct = existingOrder.product;
    const nextProduct = nextOrder.product;
    const currentQuantity = Number(existingOrder.quantity ?? 0);
    const nextQuantity = Number(nextOrder.quantity ?? 0);

    if (currentReserved && hasInventoryProduct(currentProduct)) {
      await restoreInventorySaleForOrder({
        productName: currentProduct,
        quantity: currentQuantity,
      });
    }

    try {
      if (nextReserved && hasInventoryProduct(nextProduct)) {
        await applyInventorySaleForOrder({
          productName: nextProduct,
          quantity: nextQuantity,
        });
      }
    } catch (inventoryError) {
      if (currentReserved && hasInventoryProduct(currentProduct)) {
        await applyInventorySaleForOrder({
          productName: currentProduct,
          quantity: currentQuantity,
        });
      }

      throw inventoryError;
    }

    const supabase = getSupabaseServerClient();
    const payload = toInsertPayload(nextOrder);
    const { data, error } = await supabase
      .from("orders")
      .update(payload)
      .eq("id", existingOrder.dbId)
      .select(ORDERS_SELECT)
      .single();

    if (error) {
      if (nextReserved && hasInventoryProduct(nextProduct)) {
        await restoreInventorySaleForOrder({
          productName: nextProduct,
          quantity: nextQuantity,
        });
      }

      if (currentReserved && hasInventoryProduct(currentProduct)) {
        await applyInventorySaleForOrder({
          productName: currentProduct,
          quantity: currentQuantity,
        });
      }

      throw error;
    }

    await syncInventorySoldStockWithOrders(
      [currentProduct, nextProduct].filter(hasInventoryProduct)
    );

    return NextResponse.json({ order: normalizeOrderRow(data) });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update order" },
      { status: 500 }
    );
  }
}
