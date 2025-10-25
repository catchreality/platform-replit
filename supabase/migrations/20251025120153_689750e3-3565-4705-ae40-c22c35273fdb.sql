-- Add title column to music_remixes table
ALTER TABLE public.music_remixes 
ADD COLUMN title TEXT;

-- Add a comment to explain the column
COMMENT ON COLUMN public.music_remixes.title IS 'Custom name for the remix, defaults to "Remix N" if not provided';