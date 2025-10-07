-- Add spatial fields to channel_groups table
ALTER TABLE public.channel_groups 
ADD COLUMN IF NOT EXISTS spatial_text TEXT,
ADD COLUMN IF NOT EXISTS spatial_url TEXT;