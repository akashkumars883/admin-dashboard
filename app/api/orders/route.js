import { NextResponse } from "next/server";
import {
  fetchOrdersByOrderIds,
  fetchOrdersFromDatabase,
  isOrderStockReserved,
  ORDER_COLUMNS,
  toInsertPayload,
} from "@/lib/orders-db";
import {
  applyInventorySaleForOrder,
  restoreInventorySaleForOrder,
  syncInventorySoldStockWithOrders,
} from "@/lib/inventory-db";
import {
  createOrMergeOrderWithInventory,
  hasInventoryProduct,
  resolveImportedOrder,
} from "@/lib/order-upsert";
import { getSupabaseServerClient } from "@/lib/supabase-server";

const isInventoryProductMissingError = (error) =>
  error?.message?.includes('Inventory product "') &&
  error?.message?.includes('" was not found');

const applyInventoryReservationChanges = async (orders, nextStatus) => {
  const appliedChanges = [];

  for (const order of orders) {
    if (!hasInventoryProduct(order.product)) {
      continue;
    }

    const currentlyReserved = isOrderStockReserved(order.status);
    const nextReserved = isOrderStockReserved(nextStatus);

    if (currentlyReserved === nextReserved) {
      continue;
    }

    if (nextReserved) {
      await applyInventorySaleForOrder({
        productName: order.product,
        quantity: order.quantity,
      });
      appliedChanges.push({ ...order, action: "reserved" });
      continue;
    }

    await restoreInventorySaleForOrder({
      productName: order.product,
      quantity: order.quantity,
    });
    appliedChanges.push({ ...order, action: "restored" });
  }

  return appliedChanges;
};

const rollbackInventoryReservationChanges = async (changes) => {
  for (const change of [...changes].reverse()) {
    if (change.action === "reserved") {
      await restoreInventorySaleForOrder({
        productName: change.product,
        quantity: change.quantity,
      });
      continue;
    }

    await applyInventorySaleForOrder({
      productName: change.product,
      quantity: change.quantity,
    });
  }
};

export async function GET() {
  try {
    const orders = await fetchOrdersFromDatabase();
    return NextResponse.json({ orders });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const supabase = getSupabaseServerClient();
    const body = await request.json();
    
    if (Array.isArray(body.orders)) {
      const importedOrders = [];
      const errors = [];

      for (const [index, order] of body.orders.entries()) {
        try {
          const resolvedOrder = await resolveImportedOrder(order);
          const payload = toInsertPayload(resolvedOrder);
          const importedOrder = await createOrMergeOrderWithInventory(supabase, payload);
          importedOrders.push(importedOrder);
        } catch (importError) {
          errors.push({
            row: index + 2,
            message: importError.message || "Failed to import row",
            orderId: order?.id ?? "",
          });
        }
      }

      const orders = await fetchOrdersFromDatabase();

      return NextResponse.json(
        {
          orders,
          importedOrders,
          importedCount: importedOrders.length,
          failedCount: errors.length,
          errors,
        },
        { status: errors.length > 0 ? 207 : 201 }
      );
    }

    const resolvedOrder = await resolveImportedOrder(body);
    const payload = toInsertPayload(resolvedOrder);
    const order = await createOrMergeOrderWithInventory(supabase, payload);

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to create order" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const supabase = getSupabaseServerClient();
    const body = await request.json();
    const { orderIds = [], status } = body;

    if (!Array.isArray(orderIds) || orderIds.length === 0 || !status) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const existingOrders = await fetchOrdersByOrderIds(orderIds);
    const appliedChanges = await applyInventoryReservationChanges(existingOrders, status);

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .in(ORDER_COLUMNS.orderId, orderIds);

    if (error) {
      await rollbackInventoryReservationChanges(appliedChanges);
      throw error;
    }

    await syncInventorySoldStockWithOrders(
      existingOrders.map((order) => order.product).filter(hasInventoryProduct)
    );

    const orders = await fetchOrdersFromDatabase();
    return NextResponse.json({ orders });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update orders" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const supabase = getSupabaseServerClient();
    const body = await request.json();
    const { orderIds = [] } = body;

    if (!Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json({ error: "No order ids provided" }, { status: 400 });
    }

    const existingOrders = await fetchOrdersByOrderIds(orderIds);
    const appliedChanges = [];

    for (const order of existingOrders) {
      if (!isOrderStockReserved(order.status)) {
        continue;
      }

      if (!hasInventoryProduct(order.product)) {
        continue;
      }

      try {
        await restoreInventorySaleForOrder({
          productName: order.product,
          quantity: order.quantity,
        });
        appliedChanges.push(order);
      } catch (inventoryError) {
        if (!isInventoryProductMissingError(inventoryError)) {
          throw inventoryError;
        }
      }
    }

    const { error } = await supabase
      .from("orders")
      .delete()
      .in(ORDER_COLUMNS.orderId, orderIds);

    if (error) {
      for (const order of appliedChanges.reverse()) {
        await applyInventorySaleForOrder({
          productName: order.product,
          quantity: order.quantity,
        });
      }

      throw error;
    }

    await syncInventorySoldStockWithOrders(
      existingOrders.map((order) => order.product).filter(hasInventoryProduct)
    );

    const orders = await fetchOrdersFromDatabase();
    return NextResponse.json({ orders });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete orders" },
      { status: 500 }
    );
  }
}
