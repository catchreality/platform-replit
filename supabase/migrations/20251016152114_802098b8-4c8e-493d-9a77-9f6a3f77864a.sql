-- Create music_remixes table for storing AI-generated remixes
CREATE TABLE public.music_remixes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  original_post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  remix_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.music_remixes ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Remixes are viewable by everyone"
  ON public.music_remixes FOR SELECT
  USING (true);

CREATE POLICY "Post authors can create remixes"
  ON public.music_remixes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.posts
      WHERE posts.id = original_post_id
      AND posts.author_id = auth.uid()
    )
  );

CREATE POLICY "Post authors can delete remixes"
  ON public.music_remixes FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.posts
      WHERE posts.id = original_post_id
      AND posts.author_id = auth.uid()
    )
  );

-- Create function to enforce max 3 remixes per post
CREATE OR REPLACE FUNCTION public.check_remix_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT COUNT(*) FROM public.music_remixes WHERE original_post_id = NEW.original_post_id) >= 3 THEN
    RAISE EXCEPTION 'Maximum of 3 remixes allowed per track';
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger to enforce remix limit
CREATE TRIGGER enforce_remix_limit
  BEFORE INSERT ON public.music_remixes
  FOR EACH ROW
  EXECUTE FUNCTION public.check_remix_limit();