-- Drop the existing update policy for channels
DROP POLICY IF EXISTS "Users can update their own channels or admins can update any" ON public.channels;

-- Create a new policy that allows:
-- 1. Channel owners to update their channels
-- 2. Admins to update any channel
-- 3. Collaborators to update channels they have access to
CREATE POLICY "Channel owners, admins, and collaborators can update"
ON public.channels
FOR UPDATE
USING (
  -- Either the user is the channel owner
  auth.uid() = user_id
  -- Or the user is an admin
  OR has_role(auth.uid(), 'admin')
  -- Or the user is a collaborator on this channel
  OR is_channel_admin(id, auth.uid())
);