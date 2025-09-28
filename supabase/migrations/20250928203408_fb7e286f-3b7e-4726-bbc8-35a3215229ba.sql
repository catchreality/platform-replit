-- Fix the watch party invite issue by ensuring proper policy
-- First, let's drop the problematic policy and recreate it
DROP POLICY IF EXISTS "Users can join parties when invited" ON public.watch_party_participants;

-- Create a new policy that allows users to insert their own participation record
CREATE POLICY "Users can join parties when invited" ON public.watch_party_participants
FOR INSERT 
WITH CHECK (
  -- Users can only insert records for themselves
  auth.uid() = user_id
  AND
  -- And the party must exist
  EXISTS (
    SELECT 1 FROM public.watch_parties 
    WHERE id = watch_party_participants.party_id
  )
);