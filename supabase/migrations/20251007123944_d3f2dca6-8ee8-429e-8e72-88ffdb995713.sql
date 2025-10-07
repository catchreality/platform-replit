-- Create table for user feed preference groups
CREATE TABLE public.feed_preference_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  preferences JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.feed_preference_groups ENABLE ROW LEVEL SECURITY;

-- Users can view their own preference groups
CREATE POLICY "Users can view their own preference groups"
ON public.feed_preference_groups
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own preference groups
CREATE POLICY "Users can create their own preference groups"
ON public.feed_preference_groups
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own preference groups
CREATE POLICY "Users can update their own preference groups"
ON public.feed_preference_groups
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own preference groups
CREATE POLICY "Users can delete their own preference groups"
ON public.feed_preference_groups
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_feed_preference_groups_updated_at
BEFORE UPDATE ON public.feed_preference_groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();