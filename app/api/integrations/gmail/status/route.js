import { fetchGmailIntegration } from "@/lib/gmail-db";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const integration = await fetchGmailIntegration();
    
    if (integration) {
      return NextResponse.json({ 
        connected: true, 
        email_address: integration.email_address 
      });
    }

    return NextResponse.json({ connected: false });
  } catch (error) {
    console.error("Error fetching Gmail status:", error);
    return NextResponse.json(
      { connected: false, error: "Failed to check integration status" },
      { status: 500 }
    );
  }
}
