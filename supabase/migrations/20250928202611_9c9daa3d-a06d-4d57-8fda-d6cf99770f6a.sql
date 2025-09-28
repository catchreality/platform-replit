-- Fix infinite recursion by dropping dependent policies first
DROP POLICY IF EXISTS "Watch parties are viewable by participants" ON public.watch_parties;
DROP POLICY IF EXISTS "Participants can view party members" ON public.watch_party_participants;

-- Now we can safely drop and recreate the function
DROP FUNCTION IF EXISTS public.is_watch_party_participant;

-- Create a new simplified function
CREATE OR REPLACE FUNCTION public.is_watch_party_participant(_party_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.watch_party_participants 
    WHERE party_id = _party_id 
    AND user_id = _user_id 
    AND is_active = true
  );
$$;

-- Recreate the watch_parties policy (simplified to avoid recursion)
CREATE POLICY "Watch parties are viewable by participants" ON public.watch_parties
FOR SELECT 
USING (
  -- Host can see their own parties
  auth.uid() = host_id
  OR
  -- Active participants can see the party
  public.is_watch_party_participant(id, auth.uid())
);

-- Create a new simplified policy for watch_party_participants
CREATE POLICY "Participants can view party members" ON public.watch_party_participants
FOR SELECT 
USING (
  -- Users can see their own participation record
  auth.uid() = user_id
  OR 
  -- Host can see all participants in their watch parties
  auth.uid() IN (
    SELECT host_id 
    FROM public.watch_parties 
    WHERE id = watch_party_participants.party_id
  )
);