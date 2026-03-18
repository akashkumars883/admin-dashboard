import { getSupabaseServerClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const supabase = getSupabaseServerClient();
    
    // Always fetch the first row containing the global CRM settings
    const { data, error } = await supabase
      .from("crm_settings")
      .select("config")
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return NextResponse.json({ config: data?.config || null });
  } catch (err) {
    console.error("Failed to fetch CRM settings:", err);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const supabase = getSupabaseServerClient();

    // Fetch the existing row ID to update
    const { data: existingRow } = await supabase
      .from("crm_settings")
      .select("id")
      .limit(1)
      .maybeSingle();

    if (existingRow) {
      // Update existing
      const { data, error } = await supabase
        .from("crm_settings")
        .update({
          config: body,
          updated_at: new Date().toISOString()
        })
        .eq("id", existingRow.id)
        .select("config")
        .single();

      if (error) throw error;
      return NextResponse.json({ success: true, config: data.config });
    } else {
      // Insert new if empty
      const { data, error } = await supabase
        .from("crm_settings")
        .insert({ config: body })
        .select("config")
        .single();
        
      if (error) throw error;
      return NextResponse.json({ success: true, config: data.config });
    }
  } catch (err) {
    console.error("Failed to update CRM settings:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
