-- Create albums table
CREATE TABLE public.albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  cover_photo_url TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  channel_id UUID REFERENCES public.channels(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create photos table
CREATE TABLE public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID REFERENCES public.albums(id) ON DELETE CASCADE NOT NULL,
  photo_url TEXT NOT NULL,
  caption TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on albums
ALTER TABLE public.albums ENABLE ROW LEVEL SECURITY;

-- Albums are viewable by everyone
CREATE POLICY "Albums are viewable by everyone"
ON public.albums
FOR SELECT
USING (true);

-- Users can create their own albums
CREATE POLICY "Users can create their own albums"
ON public.albums
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own albums or channel collaborators can update channel albums
CREATE POLICY "Users can update their own albums or collaborators can update channel albums"
ON public.albums
FOR UPDATE
USING (
  auth.uid() = user_id 
  OR (channel_id IS NOT NULL AND is_channel_admin(channel_id, auth.uid()))
);

-- Users can delete their own albums or channel collaborators can delete channel albums
CREATE POLICY "Users can delete their own albums or collaborators can delete channel albums"
ON public.albums
FOR DELETE
USING (
  auth.uid() = user_id 
  OR (channel_id IS NOT NULL AND is_channel_admin(channel_id, auth.uid()))
);

-- Enable RLS on photos
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;

-- Photos are viewable by everyone
CREATE POLICY "Photos are viewable by everyone"
ON public.photos
FOR SELECT
USING (true);

-- Users can add photos to their albums or channel albums they can edit
CREATE POLICY "Users can add photos to their albums"
ON public.photos
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.albums 
    WHERE id = album_id 
    AND (
      user_id = auth.uid() 
      OR (channel_id IS NOT NULL AND is_channel_admin(channel_id, auth.uid()))
    )
  )
);

-- Users can update photos in their albums
CREATE POLICY "Users can update photos in their albums"
ON public.photos
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.albums 
    WHERE id = album_id 
    AND (
      user_id = auth.uid() 
      OR (channel_id IS NOT NULL AND is_channel_admin(channel_id, auth.uid()))
    )
  )
);

-- Users can delete photos from their albums
CREATE POLICY "Users can delete photos from their albums"
ON public.photos
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.albums 
    WHERE id = album_id 
    AND (
      user_id = auth.uid() 
      OR (channel_id IS NOT NULL AND is_channel_admin(channel_id, auth.uid()))
    )
  )
);

-- Create trigger for updating albums updated_at
CREATE TRIGGER update_albums_updated_at
BEFORE UPDATE ON public.albums
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for updating photos updated_at
CREATE TRIGGER update_photos_updated_at
BEFORE UPDATE ON public.photos
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();