-- Create channel_messages table
CREATE TABLE public.channel_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.channel_messages ENABLE ROW LEVEL SECURITY;

-- Channel admins and collaborators can view messages
CREATE POLICY "Channel admins can view messages"
ON public.channel_messages
FOR SELECT
USING (
  is_channel_admin(channel_id, auth.uid())
);

-- Anyone can send messages to a channel
CREATE POLICY "Anyone can send messages to channels"
ON public.channel_messages
FOR INSERT
WITH CHECK (true);

-- Channel admins can delete messages
CREATE POLICY "Channel admins can delete messages"
ON public.channel_messages
FOR DELETE
USING (
  is_channel_admin(channel_id, auth.uid())
);

-- Create index for faster queries
CREATE INDEX idx_channel_messages_channel_id ON public.channel_messages(channel_id);
CREATE INDEX idx_channel_messages_created_at ON public.channel_messages(created_at DESC);