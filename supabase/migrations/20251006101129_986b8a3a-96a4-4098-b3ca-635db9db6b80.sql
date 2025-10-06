-- Add columns to posts table for distribution options
ALTER TABLE public.posts
ADD COLUMN post_to_channel_feed boolean DEFAULT true,
ADD COLUMN post_to_platform_feed boolean DEFAULT true,
ADD COLUMN post_to_channel_content boolean DEFAULT true,
ADD COLUMN post_to_watch boolean DEFAULT false;