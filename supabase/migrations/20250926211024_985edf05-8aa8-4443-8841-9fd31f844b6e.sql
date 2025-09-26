-- Add thumbnail_url column to posts table
ALTER TABLE public.posts 
ADD COLUMN thumbnail_url text;