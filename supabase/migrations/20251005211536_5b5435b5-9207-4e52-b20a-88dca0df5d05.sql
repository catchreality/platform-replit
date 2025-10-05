-- Add channel settings columns
ALTER TABLE public.channels
ADD COLUMN subscription_fee_cents INTEGER DEFAULT 0,
ADD COLUMN allow_advertising BOOLEAN DEFAULT false,
ADD COLUMN allow_feed_interactions BOOLEAN DEFAULT true,
ADD COLUMN allow_user_posts BOOLEAN DEFAULT false,
ADD COLUMN allow_user_uploads BOOLEAN DEFAULT false;