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

export async function GET(request) {
  try {
    // 1. Verify cron secret to prevent unauthorized triggers
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    const origin = request.nextUrl.origin;
    const integration = await fetchGmailIntegration();

    if (!integration || !integration.access_token) {
      return NextResponse.json(
        { message: "Gmail not connected, skipping auto-sync." },
        { status: 200 }
      );
    }

    let accessToken = integration.access_token;

    // Proactively refresh token if refresh_token exists
    if (integration.refresh_token) {
      try {
        const refreshResponse = await refreshGoogleAccessToken({
          refreshToken: integration.refresh_token,
          origin,
        });
        accessToken = refreshResponse.access_token;
      } catch (e) {
        console.warn("Cron failed to refresh token, using old one", e.message);
      }
    }

    const messagesResponse = await listFlipkartOrderMessages(accessToken);
    const messages = messagesResponse.messages || [];
    
    let processedCount = 0;
    const supabase = getSupabaseServerClient();

    for (const msgRef of messages) {
      try {
        const alreadyProcessed = await isMessageAlreadyProcessed(msgRef.id);
        if (alreadyProcessed) continue;

        const fullMessage = await fetchGmailMessage(accessToken, msgRef.id);
        const text = extractMessageText(fullMessage);
        const orderDetails = parseFlipkartOrderEmail(text);
        
        if (!orderDetails || !orderDetails.marketplace_order_id) {
            await markMessageAsProcessed({
              providerMessageId: msgRef.id,
              gmailIntegrationId: integration.id
            });
            continue;
        }

        const dateHeader = fullMessage.payload?.headers?.find(
          (h) => h.name.toLowerCase() === "date"
        );
        const emailDate = dateHeader ? new Date(dateHeader.value).toISOString() : orderDetails.order_date;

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

        await markMessageAsProcessed({
           providerMessageId: msgRef.id,
           orderId: resolvedOrder.id,
           gmailIntegrationId: integration.id
        });

        processedCount++;

      } catch (err) {
        console.error(`Cron error on msg ${msgRef.id}:`, err);
      }
    }

    return NextResponse.json({
      success: true,
      processed: processedCount,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    console.error("Cron Execution Failure:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
