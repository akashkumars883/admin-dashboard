-- Create the Settings table to hold the global CRM configuration
CREATE TABLE public.crm_settings (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id uuid, -- Optional: used if you have multi-tenant auth in the future
    config jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- Secure it with RLS (Row Level Security)
ALTER TABLE public.crm_settings ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users or service roles to access the settings
CREATE POLICY "Allow authenticated users full access to settings" ON public.crm_settings
    FOR ALL TO authenticated USING (true);

-- Insert a default row so the system always has 1 configuration object to pull from
INSERT INTO public.crm_settings (config) VALUES ('{}');
