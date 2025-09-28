-- Fix the infinite recursion in watch_parties RLS policy
DROP POLICY "Watch parties are viewable by participants" ON public.watch_parties;

-- Recreate the policy with correct reference
CREATE POLICY "Watch parties are viewable by participants" 
ON public.watch_parties 
FOR SELECT 
USING (
  auth.uid() = host_id OR 
  auth.uid() IN (
    SELECT user_id 
    FROM watch_party_participants 
    WHERE party_id = watch_parties.id AND is_active = true
  )
);