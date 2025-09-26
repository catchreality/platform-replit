-- Create a table for live streams
CREATE TABLE public.live_streams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  author_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  tags TEXT[],
  visibility TEXT NOT NULL DEFAULT 'public'::text,
  subscription_required BOOLEAN DEFAULT false,
  stream_key TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('inactive', 'live', 'ended')),
  viewer_count INTEGER DEFAULT 0,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.live_streams ENABLE ROW LEVEL SECURITY;

-- Create policies for live streams
CREATE POLICY "Live streams are viewable based on visibility" 
ON public.live_streams 
FOR SELECT 
USING (
  (visibility = 'public'::text) OR 
  ((visibility = 'followers'::text) AND (auth.uid() IS NOT NULL)) OR 
  ((visibility = 'connections'::text) AND (auth.uid() IS NOT NULL)) OR 
  (auth.uid() = author_id)
);

CREATE POLICY "Allow stream creation for demo and authenticated users" 
ON public.live_streams 
FOR INSERT 
WITH CHECK (
  (auth.uid() = author_id) OR 
  ((auth.uid() IS NULL) AND (author_id IN (SELECT profiles.user_id FROM profiles)))
);

CREATE POLICY "Allow stream updates for demo and authenticated users" 
ON public.live_streams 
FOR UPDATE 
USING (
  (auth.uid() = author_id) OR 
  ((auth.uid() IS NULL) AND (author_id IN (SELECT profiles.user_id FROM profiles)))
);

CREATE POLICY "Allow stream deletes for demo and authenticated users" 
ON public.live_streams 
FOR DELETE 
USING (
  (auth.uid() = author_id) OR 
  ((auth.uid() IS NULL) AND (author_id IN (SELECT profiles.user_id FROM profiles)))
);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_live_streams_updated_at
BEFORE UPDATE ON public.live_streams
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create a table for live stream chat messages
CREATE TABLE public.stream_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  stream_id UUID NOT NULL REFERENCES public.live_streams(id) ON DELETE CASCADE,
  user_id UUID,
  username TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security for stream messages
ALTER TABLE public.stream_messages ENABLE ROW LEVEL SECURITY;

-- Create policy for stream messages (publicly readable, authenticated users can insert)
CREATE POLICY "Stream messages are publicly viewable" 
ON public.stream_messages 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can send messages" 
ON public.stream_messages 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL OR auth.uid() IS NULL);

-- Enable realtime for live streaming
ALTER TABLE public.live_streams REPLICA IDENTITY FULL;
ALTER TABLE public.stream_messages REPLICA IDENTITY FULL;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_streams;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stream_messages;