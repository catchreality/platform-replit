-- Add display_order column to posts table for admin-controlled ordering
ALTER TABLE public.posts
ADD COLUMN display_order INTEGER DEFAULT 0;

-- Create index for better performance when ordering
CREATE INDEX idx_posts_display_order ON public.posts(display_order DESC);

-- Update existing posts to have sequential display_order based on created_at
WITH ordered_posts AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at DESC) as row_num
  FROM public.posts
)
UPDATE public.posts
SET display_order = ordered_posts.row_num
FROM ordered_posts
WHERE posts.id = ordered_posts.id;