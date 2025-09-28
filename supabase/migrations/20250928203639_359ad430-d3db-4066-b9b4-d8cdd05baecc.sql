-- Add pay-per-view functionality to live_streams table
ALTER TABLE public.live_streams 
ADD COLUMN IF NOT EXISTS pay_per_view boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS price_cents integer DEFAULT 0;