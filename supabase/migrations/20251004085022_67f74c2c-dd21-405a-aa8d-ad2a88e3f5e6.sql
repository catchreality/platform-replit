-- Create channels table for organizing user content
CREATE TABLE public.channels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  avatar_url TEXT,
  banner_url TEXT,
  group_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, name)
);

-- Add channel_id to posts table
ALTER TABLE public.posts
ADD COLUMN channel_id UUID REFERENCES public.channels(id) ON DELETE SET NULL;

-- Enable RLS on channels
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;

-- Channels are viewable by everyone
CREATE POLICY "Channels are viewable by everyone"
ON public.channels FOR SELECT
USING (true);

-- Users can create their own channels
CREATE POLICY "Users can create their own channels"
ON public.channels FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own channels
CREATE POLICY "Users can update their own channels"
ON public.channels FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own channels
CREATE POLICY "Users can delete their own channels"
ON public.channels FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_channels_updated_at
BEFORE UPDATE ON public.channels
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();