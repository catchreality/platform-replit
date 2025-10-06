-- Add spatial_text and spatial_url columns to channels table
ALTER TABLE public.channels
ADD COLUMN spatial_text TEXT,
ADD COLUMN spatial_url TEXT;