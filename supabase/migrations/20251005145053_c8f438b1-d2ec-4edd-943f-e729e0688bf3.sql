-- Allow admins to create channels for any user
DROP POLICY IF EXISTS "Users can create their own channels" ON public.channels;

CREATE POLICY "Users can create their own channels or admins can create for anyone"
ON public.channels
FOR INSERT
WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Allow admins to update posts when migrating to channels
DROP POLICY IF EXISTS "Users can update own posts or admins can update any" ON public.posts;

CREATE POLICY "Users can update own posts or admins can update any"
ON public.posts
FOR UPDATE
USING (auth.uid() = author_id OR auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin'));