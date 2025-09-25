-- Update profiles RLS policy to allow demo profile updates
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

-- Allow profile updates for demo users (no auth) and authenticated users
CREATE POLICY "Allow profile updates for demo and authenticated users"
ON public.profiles FOR UPDATE
USING (
  -- Either authenticated user matches user_id
  (auth.uid() = user_id) 
  OR 
  -- Or no authentication (demo user)
  (auth.uid() IS NULL)
);