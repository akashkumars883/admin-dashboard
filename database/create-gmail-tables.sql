-- Table to store connected Gmail accounts and their OAuth tokens
CREATE TABLE public.gmail_integrations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  email_address text NOT NULL UNIQUE,
  access_token text NOT NULL,
  refresh_token text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Table to track processed message IDs and prevent duplicates
CREATE TABLE public.gmail_processed_messages (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  provider_message_id text NOT NULL UNIQUE,
  order_id text,
  gmail_integration_id uuid REFERENCES public.gmail_integrations(id) ON DELETE CASCADE,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Recommended RLS (Row Level Security) policies to secure the tables
ALTER TABLE public.gmail_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gmail_processed_messages ENABLE ROW LEVEL SECURITY;

-- Creating policies to allow authenticated users to view/edit integrations
CREATE POLICY "Allow authenticated users full access to integrations" ON public.gmail_integrations
  FOR ALL TO authenticated USING (true);

CREATE POLICY "Allow authenticated users full access to processed messages" ON public.gmail_processed_messages
  FOR ALL TO authenticated USING (true);
