import { getSupabaseServerClient } from "@/lib/supabase-server";

const GMAIL_INTEGRATIONS_TABLE = "gmail_integrations";
const GMAIL_PROCESSED_MESSAGES_TABLE = "gmail_processed_messages";

export const fetchGmailIntegration = async () => {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(GMAIL_INTEGRATIONS_TABLE)
    .select("*")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ?? null;
};

export const upsertGmailIntegration = async (values) => {
  const supabase = getSupabaseServerClient();
  const existingIntegration = await fetchGmailIntegration();

  if (existingIntegration) {
    const { data, error } = await supabase
      .from(GMAIL_INTEGRATIONS_TABLE)
      .update(values)
      .eq("id", existingIntegration.id)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  const { data, error } = await supabase
    .from(GMAIL_INTEGRATIONS_TABLE)
    .insert(values)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const isMessageAlreadyProcessed = async (providerMessageId) => {
  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from(GMAIL_PROCESSED_MESSAGES_TABLE)
    .select("id")
    .eq("provider_message_id", providerMessageId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return Boolean(data);
};

export const markMessageAsProcessed = async ({
  providerMessageId,
  orderId,
  gmailIntegrationId,
}) => {
  const supabase = getSupabaseServerClient();
  const { error } = await supabase.from(GMAIL_PROCESSED_MESSAGES_TABLE).insert({
    provider_message_id: providerMessageId,
    order_id: orderId || null,
    gmail_integration_id: gmailIntegrationId || null,
  });

  if (error && error.code !== "23505") {
    throw error;
  }
};
