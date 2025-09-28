-- Fix live_streams table constraint to ensure proper status values
ALTER TABLE public.live_streams DROP CONSTRAINT IF EXISTS live_streams_status_check;
ALTER TABLE public.live_streams ADD CONSTRAINT live_streams_status_check 
  CHECK (status IN ('inactive', 'live', 'ended', 'scheduled'));