-- Create channel_groups table to store group metadata
CREATE TABLE IF NOT EXISTS public.channel_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  avatar_url TEXT,
  banner_url TEXT,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.channel_groups ENABLE ROW LEVEL SECURITY;

-- Create policies for channel_groups
CREATE POLICY "Channel groups are viewable by everyone" 
ON public.channel_groups 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own channel groups" 
ON public.channel_groups 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own channel groups" 
ON public.channel_groups 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own channel groups" 
ON public.channel_groups 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_channel_groups_updated_at
BEFORE UPDATE ON public.channel_groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();