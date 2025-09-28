-- Create watch party tables for synchronized video viewing

-- Watch parties table
CREATE TABLE public.watch_parties (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_id UUID NOT NULL,
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  video_id UUID,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Watch party participants table
CREATE TABLE public.watch_party_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  party_id UUID NOT NULL REFERENCES public.watch_parties(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(party_id, user_id)
);

-- Watch party state table for real-time synchronization
CREATE TABLE public.watch_party_state (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  party_id UUID NOT NULL REFERENCES public.watch_parties(id) ON DELETE CASCADE UNIQUE,
  playback_time NUMERIC NOT NULL DEFAULT 0,
  is_playing BOOLEAN NOT NULL DEFAULT false,
  last_updated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_by UUID NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.watch_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_party_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watch_party_state ENABLE ROW LEVEL SECURITY;

-- RLS Policies for watch_parties
CREATE POLICY "Watch parties are viewable by participants" 
ON public.watch_parties 
FOR SELECT 
USING (
  auth.uid() = host_id 
  OR 
  auth.uid() IN (
    SELECT user_id FROM public.watch_party_participants 
    WHERE party_id = id AND is_active = true
  )
);

CREATE POLICY "Users can create watch parties" 
ON public.watch_parties 
FOR INSERT 
WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Hosts can update their watch parties" 
ON public.watch_parties 
FOR UPDATE 
USING (auth.uid() = host_id);

CREATE POLICY "Hosts can delete their watch parties" 
ON public.watch_parties 
FOR DELETE 
USING (auth.uid() = host_id);

-- RLS Policies for watch_party_participants
CREATE POLICY "Participants can view party members" 
ON public.watch_party_participants 
FOR SELECT 
USING (
  auth.uid() = user_id 
  OR 
  auth.uid() IN (
    SELECT host_id FROM public.watch_parties WHERE id = party_id
  )
  OR
  auth.uid() IN (
    SELECT user_id FROM public.watch_party_participants 
    WHERE party_id = watch_party_participants.party_id AND is_active = true
  )
);

CREATE POLICY "Users can join parties when invited" 
ON public.watch_party_participants 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave parties" 
ON public.watch_party_participants 
FOR UPDATE 
USING (auth.uid() = user_id);

-- RLS Policies for watch_party_state
CREATE POLICY "Party state is viewable by participants" 
ON public.watch_party_state 
FOR SELECT 
USING (
  auth.uid() IN (
    SELECT host_id FROM public.watch_parties WHERE id = party_id
  )
  OR
  auth.uid() IN (
    SELECT user_id FROM public.watch_party_participants 
    WHERE party_id = watch_party_state.party_id AND is_active = true
  )
);

CREATE POLICY "Hosts can control party state" 
ON public.watch_party_state 
FOR ALL
USING (
  auth.uid() IN (
    SELECT host_id FROM public.watch_parties WHERE id = party_id
  )
);

-- Triggers for updated_at columns
CREATE TRIGGER update_watch_parties_updated_at
BEFORE UPDATE ON public.watch_parties
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update party state timestamp
CREATE OR REPLACE FUNCTION public.update_party_state_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.last_updated = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_watch_party_state_timestamp
BEFORE UPDATE ON public.watch_party_state
FOR EACH ROW
EXECUTE FUNCTION public.update_party_state_timestamp();

-- Enable realtime for all watch party tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.watch_parties;
ALTER PUBLICATION supabase_realtime ADD TABLE public.watch_party_participants;
ALTER PUBLICATION supabase_realtime ADD TABLE public.watch_party_state;