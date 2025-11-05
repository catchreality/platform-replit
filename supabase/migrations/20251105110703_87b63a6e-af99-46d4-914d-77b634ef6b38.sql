-- Add new columns to live_streams table for stream persistence and watch page visibility
ALTER TABLE public.live_streams 
ADD COLUMN IF NOT EXISTS keep_after_end BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS show_on_watch BOOLEAN DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.live_streams.keep_after_end IS 'Whether to keep the stream on the platform after it ends';
COMMENT ON COLUMN public.live_streams.show_on_watch IS 'Whether to show the stream on the watch page';