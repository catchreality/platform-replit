-- Drop the existing insert policy for channel_collaborators
DROP POLICY IF EXISTS "Channel owners can add collaborators" ON public.channel_collaborators;

-- Create a new policy that allows:
-- 1. Channel owners to add any collaborator
-- 2. Users to add themselves as collaborators
CREATE POLICY "Channel owners can add collaborators or users can add themselves"
ON public.channel_collaborators
FOR INSERT
WITH CHECK (
  -- Either the user is the channel owner
  auth.uid() IN (
    SELECT user_id 
    FROM public.channels 
    WHERE id = channel_id
  )
  -- Or the user is adding themselves
  OR auth.uid() = user_id
);