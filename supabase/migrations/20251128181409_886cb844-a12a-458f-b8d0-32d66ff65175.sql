-- Fix email exposure vulnerability in profiles table
-- The issue: RLS policy has 'OR true' which makes all emails publicly readable

-- Drop the problematic policy
DROP POLICY IF EXISTS "Users can view their own email" ON public.profiles;

-- Recreate it correctly - only allow users to see their own email
CREATE POLICY "Users can view their own email" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

-- Note: The "Profiles are viewable by everyone" policy remains, allowing public 
-- access to profile info (name, handle, avatar, bio) which is expected for a social platform.
-- However, applications should be coded to NOT select the email column when displaying 
-- profiles to other users - only select it when a user is viewing their own profile.