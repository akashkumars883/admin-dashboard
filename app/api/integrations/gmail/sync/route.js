import {
  fetchGmailIntegration,
  isMessageAlreadyProcessed,
  markMessageAsProcessed,
} from "@/lib/gmail-db";
import {
  refreshGoogleAccessToken,
  listFlipkartOrderMessages,
  fetchGmailMessage,
  extractMessageText,
} from "@/lib/gmail-client";
import { parseFlipkartOrderEmail } from "@/lib/flipkart-email-parser";
import { createOrMergeOrderWithInventory, resolveImportedOrder } from "@/lib/order-upsert";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    const origin = request.nextUrl.origin;
    const integration = await fetchGmailIntegration();

    if (!integration || !integration.access_token) {
      return NextResponse.json(
        { error: "Gmail is not connected. Please connect from settings first." },
        { status: 400 }
      );
    }

    let accessToken = integration.access_token;

    // Refresh token proactively (in a real app, you'd check expiry)
    // Here we just try it if we have a refresh token to be safe if it's been a while.
    if (integration.refresh_token) {
      try {
        const refreshResponse = await refreshGoogleAccessToken({
          refreshToken: integration.refresh_token,
          origin,
        });
        accessToken = refreshResponse.access_token;
      } catch (e) {
        console.warn("Failed to refresh token, proceeding with existing token", e.message);
      }
    }

    const messagesResponse = await listFlipkartOrderMessages(accessToken);
    const messages = messagesResponse.messages || [];
    
    let processedCount = 0;
    let skippedCount = 0;
    const errors = [];
    
    const supabase = getSupabaseServerClient();

    for (const msgRef of messages) {
      try {
        // 1. Check if already processed
        const alreadyProcessed = await isMessageAlreadyProcessed(msgRef.id);
        if (alreadyProcessed) {
          skippedCount++;
          continue;
        }

        // 2. Fetch full message
        const fullMessage = await fetchGmailMessage(accessToken, msgRef.id);
        
        // 3. Extract text
        const text = extractMessageText(fullMessage);
        
        // 4. Parse details
        const orderDetails = parseFlipkartOrderEmail(text);
        
        if (!orderDetails || !orderDetails.marketplace_order_id) {
           // Mark as processed anyway so we don't keep failing on it
           await markMessageAsProcessed({
             providerMessageId: msgRef.id,
             gmailIntegrationId: integration.id
           });
           skippedCount++;
           continue;
        }

        // Extract accurate date from email headers
        const dateHeader = fullMessage.payload?.headers?.find(
          (h) => h.name.toLowerCase() === "date"
        );
        const emailDate = dateHeader ? new Date(dateHeader.value).toISOString() : orderDetails.order_date;

        // 5. Build order payload compatible with existing system
        const resolvedOrder = await resolveImportedOrder({
            id: orderDetails.marketplace_order_id,
            product: orderDetails.product_name,
            skuId: orderDetails.sku,
            price: orderDetails.total_amount,
            settlementAmount: orderDetails.total_amount,
            quantity: orderDetails.quantity || 1,
            marketplace: "Flipkart",
            status: 'Pending',
            date: emailDate,
        });

        // 6. Insert order
        await createOrMergeOrderWithInventory(supabase, {
            order_id: resolvedOrder.id,
            product_name: resolvedOrder.product,
            sku_id: resolvedOrder.skuId,
            selling_price: resolvedOrder.price,
            settlement_amount: resolvedOrder.settlementAmount,
            marketplace: resolvedOrder.marketplace,
            quantity: resolvedOrder.quantity,
            status: resolvedOrder.status,
            order_date: resolvedOrder.date
        });

        // 7. Mark as processed
        await markMessageAsProcessed({
           providerMessageId: msgRef.id,
           orderId: resolvedOrder.id,
           gmailIntegrationId: integration.id
        });

        processedCount++;

      } catch (err) {
        console.error(`Error processing message ${msgRef.id}:`, err);
        errors.push({ id: msgRef.id, error: err.message });
      }
    }

    return NextResponse.json({
      success: true,
      processed: processedCount,
      skipped: skippedCount,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (err) {
    console.error("Gmail Sync Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to sync Gmail orders" },
      { status: 500 }
    );
  }
}
