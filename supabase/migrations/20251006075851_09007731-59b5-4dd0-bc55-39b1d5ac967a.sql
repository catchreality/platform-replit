-- Fix RLS policy for channel_collaborators_display to allow proper admin access
DROP POLICY IF EXISTS "Channel owners can add display collaborators" ON public.channel_collaborators_display;

CREATE POLICY "Channel owners and admins can add display collaborators"
ON public.channel_collaborators_display
FOR INSERT
WITH CHECK (
  -- Channel owner
  auth.uid() IN (
    SELECT user_id 
    FROM public.channels 
    WHERE id = channel_collaborators_display.channel_id
  )
  OR
  -- Channel admin (in channel_collaborators table)
  auth.uid() IN (
    SELECT user_id 
    FROM public.channel_collaborators 
    WHERE channel_id = channel_collaborators_display.channel_id
  )
);