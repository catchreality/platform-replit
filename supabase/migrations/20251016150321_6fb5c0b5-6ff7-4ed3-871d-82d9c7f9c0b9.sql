-- Add soundtrack URL and mute original audio flag to posts table
ALTER TABLE public.posts 
ADD COLUMN IF NOT EXISTS soundtrack_url TEXT,
ADD COLUMN IF NOT EXISTS mute_original_audio BOOLEAN DEFAULT false;