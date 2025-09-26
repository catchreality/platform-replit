-- Fix search path security warning by setting search_path on the function
CREATE OR REPLACE FUNCTION public.update_post_counts()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update like count
  IF TG_TABLE_NAME = 'likes' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE public.posts 
      SET like_count = (SELECT COUNT(*) FROM public.likes WHERE post_id = NEW.post_id)
      WHERE id = NEW.post_id;
    ELSIF TG_OP = 'DELETE' THEN
      UPDATE public.posts 
      SET like_count = (SELECT COUNT(*) FROM public.likes WHERE post_id = OLD.post_id)
      WHERE id = OLD.post_id;
    END IF;
  END IF;

  -- Update comment count
  IF TG_TABLE_NAME = 'comments' THEN
    IF TG_OP = 'INSERT' THEN
      UPDATE public.posts 
      SET comment_count = (SELECT COUNT(*) FROM public.comments WHERE post_id = NEW.post_id)
      WHERE id = NEW.post_id;
    ELSIF TG_OP = 'DELETE' THEN
      UPDATE public.posts 
      SET comment_count = (SELECT COUNT(*) FROM public.comments WHERE post_id = OLD.post_id)
      WHERE id = OLD.post_id;
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    RETURN NEW;
  ELSE
    RETURN OLD;
  END IF;
END;
$$;