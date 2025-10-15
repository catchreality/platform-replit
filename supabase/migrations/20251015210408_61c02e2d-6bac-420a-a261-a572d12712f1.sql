-- Add tags to photos table
ALTER TABLE public.photos
ADD COLUMN tagged_user_ids uuid[] DEFAULT '{}',
ADD COLUMN tagged_channel_ids uuid[] DEFAULT '{}';

-- Update albums table to support cover photo selection
ALTER TABLE public.albums
ADD COLUMN cover_photo_id uuid REFERENCES public.photos(id) ON DELETE SET NULL;