-- Update RLS policy to allow demo profile creation without authentication
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

-- Create new policy that allows both authenticated users and demo profiles
CREATE POLICY "Users can insert their own profile or demo profiles" 
ON public.profiles 
FOR INSERT 
WITH CHECK (
  -- Allow if user is authenticated and inserting their own profile
  (auth.uid() IS NOT NULL AND auth.uid() = user_id) 
  OR 
  -- Allow demo profiles when user is not authenticated
  (auth.uid() IS NULL)
);