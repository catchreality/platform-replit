-- Add album_id column to posts table for music album organization
ALTER TABLE public.posts
ADD COLUMN album_id UUID REFERENCES public.albums(id) ON DELETE SET NULL;