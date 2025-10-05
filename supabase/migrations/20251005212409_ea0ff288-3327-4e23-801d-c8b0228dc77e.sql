-- Create channel_collaborators table
CREATE TABLE public.channel_collaborators (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

-- Enable RLS
ALTER TABLE public.channel_collaborators ENABLE ROW LEVEL SECURITY;

-- Collaborators are viewable by everyone (to show who manages a channel)
CREATE POLICY "Collaborators are viewable by everyone"
ON public.channel_collaborators
FOR SELECT
USING (true);

-- Channel owners can add collaborators
CREATE POLICY "Channel owners can add collaborators"
ON public.channel_collaborators
FOR INSERT
WITH CHECK (
  auth.uid() IN (
    SELECT user_id FROM public.channels WHERE id = channel_id
  )
);

-- Channel owners can remove collaborators
CREATE POLICY "Channel owners can remove collaborators"
ON public.channel_collaborators
FOR DELETE
USING (
  auth.uid() IN (
    SELECT user_id FROM public.channels WHERE id = channel_id
  )
);

-- Create helper function to check if user is channel admin (owner or collaborator)
CREATE OR REPLACE FUNCTION public.is_channel_admin(_channel_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.channels WHERE id = _channel_id AND user_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM public.channel_collaborators WHERE channel_id = _channel_id AND user_id = _user_id
  );
$$;