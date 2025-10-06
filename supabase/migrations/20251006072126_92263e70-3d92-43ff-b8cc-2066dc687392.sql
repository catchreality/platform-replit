-- Create channel_collaborators_display table for non-admin collaborators
-- These are users who collaborate on the channel but may not have admin permissions
CREATE TABLE IF NOT EXISTS public.channel_collaborators_display (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

-- Enable RLS
ALTER TABLE public.channel_collaborators_display ENABLE ROW LEVEL SECURITY;

-- Policies for channel_collaborators_display
CREATE POLICY "Collaborators display are viewable by everyone"
  ON public.channel_collaborators_display
  FOR SELECT
  USING (true);

CREATE POLICY "Channel owners can add display collaborators"
  ON public.channel_collaborators_display
  FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM public.channels WHERE id = channel_collaborators_display.channel_id
    )
    OR is_channel_admin(channel_collaborators_display.channel_id, auth.uid())
  );

CREATE POLICY "Channel owners can remove display collaborators"
  ON public.channel_collaborators_display
  FOR DELETE
  USING (
    auth.uid() IN (
      SELECT user_id FROM public.channels WHERE id = channel_collaborators_display.channel_id
    )
    OR is_channel_admin(channel_collaborators_display.channel_id, auth.uid())
  );