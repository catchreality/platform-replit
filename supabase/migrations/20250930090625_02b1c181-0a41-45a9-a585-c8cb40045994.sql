-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  link TEXT,
  related_user_id UUID,
  related_item_id UUID,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policy for users to view their own notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = user_id);

-- Create policy for creating notifications
CREATE POLICY "Anyone can create notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (true);

-- Create policy for users to update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create policy for users to delete their own notifications
CREATE POLICY "Users can delete their own notifications" 
ON public.notifications 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create index for better query performance
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_read ON public.notifications(read);

-- Create function to create notification for connection request
CREATE OR REPLACE FUNCTION public.notify_connection_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  requester_name TEXT;
BEGIN
  -- Get requester's display name or handle
  SELECT COALESCE(display_name, handle) INTO requester_name
  FROM public.profiles
  WHERE user_id = NEW.requester_id;

  -- Create notification for recipient
  INSERT INTO public.notifications (
    user_id,
    type,
    title,
    message,
    link,
    related_user_id,
    related_item_id
  ) VALUES (
    NEW.recipient_id,
    'connection_request',
    'New Connection Request',
    requester_name || ' sent you a connection request',
    '/profile',
    NEW.requester_id,
    NEW.id
  );

  RETURN NEW;
END;
$$;

-- Create trigger for connection requests
CREATE TRIGGER on_connection_request_created
  AFTER INSERT ON public.connections
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_connection_request();

-- Create function to create notification for accepted connection
CREATE OR REPLACE FUNCTION public.notify_connection_accepted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  accepter_name TEXT;
BEGIN
  -- Only notify if status changed to accepted
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    -- Get accepter's display name or handle
    SELECT COALESCE(display_name, handle) INTO accepter_name
    FROM public.profiles
    WHERE user_id = NEW.recipient_id;

    -- Create notification for requester
    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      message,
      link,
      related_user_id,
      related_item_id
    ) VALUES (
      NEW.requester_id,
      'connection_accepted',
      'Connection Accepted',
      accepter_name || ' accepted your connection request',
      '/profile',
      NEW.recipient_id,
      NEW.id
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for connection acceptance
CREATE TRIGGER on_connection_accepted
  AFTER UPDATE ON public.connections
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_connection_accepted();