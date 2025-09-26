-- Add content_type column to posts table for categorizing uploads
ALTER TABLE public.posts ADD COLUMN content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'image', 'video', 'music', 'immersive'));

-- Create index for better performance when filtering by content type
CREATE INDEX idx_posts_content_type ON public.posts(content_type);