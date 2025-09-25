-- Update posts RLS policies to allow demo posts
DROP POLICY IF EXISTS "Users can create their own posts" ON public.posts;
DROP POLICY IF EXISTS "Users can update their own posts" ON public.posts;
DROP POLICY IF EXISTS "Users can delete their own posts" ON public.posts;

-- Allow posts creation for demo users (no auth) and authenticated users
CREATE POLICY "Allow post creation for demo and authenticated users"
ON public.posts FOR INSERT
WITH CHECK (
  -- Either authenticated user matches author_id
  (auth.uid() = author_id) 
  OR 
  -- Or no authentication but author_id exists in profiles table
  (auth.uid() IS NULL AND author_id IN (SELECT user_id FROM public.profiles))
);

-- Allow post updates for demo and authenticated users
CREATE POLICY "Allow post updates for demo and authenticated users"
ON public.posts FOR UPDATE
USING (
  -- Either authenticated user matches author_id
  (auth.uid() = author_id) 
  OR 
  -- Or no authentication but author_id exists in profiles table
  (auth.uid() IS NULL AND author_id IN (SELECT user_id FROM public.profiles))
);

-- Allow post deletes for demo and authenticated users
CREATE POLICY "Allow post deletes for demo and authenticated users"
ON public.posts FOR DELETE
USING (
  -- Either authenticated user matches author_id
  (auth.uid() = author_id) 
  OR 
  -- Or no authentication but author_id exists in profiles table
  (auth.uid() IS NULL AND author_id IN (SELECT user_id FROM public.profiles))
);