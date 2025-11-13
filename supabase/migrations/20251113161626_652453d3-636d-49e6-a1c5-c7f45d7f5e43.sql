-- Create channel_follows table
CREATE TABLE public.channel_follows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

-- Enable RLS
ALTER TABLE public.channel_follows ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view channel follows"
  ON public.channel_follows
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can follow channels"
  ON public.channel_follows
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unfollow channels"
  ON public.channel_follows
  FOR DELETE
  USING (auth.uid() = user_id);

-- Add index for better performance
CREATE INDEX idx_channel_follows_channel_id ON public.channel_follows(channel_id);
CREATE INDEX idx_channel_follows_user_id ON public.channel_follows(user_id);