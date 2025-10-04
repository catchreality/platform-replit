-- Add column to track where content was uploaded from
ALTER TABLE public.posts 
ADD COLUMN uploaded_from text DEFAULT 'create_page' CHECK (uploaded_from IN ('create_page', 'profile_page'));

COMMENT ON COLUMN public.posts.uploaded_from IS 'Tracks whether content was uploaded from the Create page or Profile page';