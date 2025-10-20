-- Update the posts update policy to allow channel admins/collaborators to update posts in their channel
DROP POLICY IF EXISTS "Users can update own posts or admins can update any" ON public.posts;

CREATE POLICY "Users can update own posts or channel admins can update any"
ON public.posts
FOR UPDATE
USING (
  (auth.uid() = author_id) 
  OR (auth.uid() IS NULL) 
  OR has_role(auth.uid(), 'admin'::app_role)
  OR (channel_id IS NOT NULL AND is_channel_admin(channel_id, auth.uid()))
);