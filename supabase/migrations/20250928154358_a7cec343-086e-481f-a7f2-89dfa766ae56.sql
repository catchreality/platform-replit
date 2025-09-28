-- First drop the problematic policy completely
DROP POLICY IF EXISTS "Watch parties are viewable by participants" ON public.watch_parties;

-- Create a simpler policy that avoids recursion by using a security definer function
CREATE OR REPLACE FUNCTION public.is_watch_party_participant(_party_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.watch_party_participants 
    WHERE party_id = _party_id 
    AND user_id = _user_id 
    AND is_active = true
  );
$$;

-- Recreate the policy using the security definer function
CREATE POLICY "Watch parties are viewable by participants" 
ON public.watch_parties 
FOR SELECT 
USING (
  auth.uid() = host_id OR 
  public.is_watch_party_participant(id, auth.uid())
);