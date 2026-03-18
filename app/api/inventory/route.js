import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import {
  fetchInventoryFromDatabase,
  INVENTORY_COLUMNS,
  INVENTORY_SELECT,
  normalizeInventoryRow,
  toInventoryInsertPayload,
} from "@/lib/inventory-db";

export async function GET() {
  try {
    const inventory = await fetchInventoryFromDatabase();
    return NextResponse.json({ inventory });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch inventory" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const supabase = getSupabaseServerClient();
    const body = await request.json();
    const payload = toInventoryInsertPayload(body);

    const { data, error } = await supabase
      .from("inventory")
      .insert(payload)
      .select(INVENTORY_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ product: normalizeInventoryRow(data) }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to create inventory item" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const supabase = getSupabaseServerClient();
    const body = await request.json();
    const { id, isFullEdit, ...updateFields } = body;

    if (!id) {
      return NextResponse.json({ error: "Inventory id is required" }, { status: 400 });
    }

    let payloadToUpdate = {};
    if (isFullEdit) {
      payloadToUpdate = toInventoryInsertPayload(updateFields);
    } else {
      payloadToUpdate = {
        [INVENTORY_COLUMNS.currentStock]: updateFields.currentStock,
        [INVENTORY_COLUMNS.soldStock]: updateFields.soldStock,
      };
    }

    const { data, error } = await supabase
      .from("inventory")
      .update(payloadToUpdate)
      .eq(INVENTORY_COLUMNS.id, id)
      .select(INVENTORY_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({ product: normalizeInventoryRow(data) });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update inventory" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const supabase = getSupabaseServerClient();
    const body = await request.json();
    const { ids = [] } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "No inventory ids provided" }, { status: 400 });
    }

    const { error } = await supabase
      .from("inventory")
      .delete()
      .in(INVENTORY_COLUMNS.id, ids);

    if (error) {
      throw error;
    }

    const inventory = await fetchInventoryFromDatabase();
    return NextResponse.json({ inventory });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete inventory items" },
      { status: 500 }
    );
  }
}
