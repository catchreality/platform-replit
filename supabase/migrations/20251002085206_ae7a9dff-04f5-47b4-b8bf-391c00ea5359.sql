-- Fix admin_delete_user function to properly cascade deletions
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Check if caller is admin
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can delete users';
  END IF;
  
  -- Prevent admins from deleting themselves
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot delete your own account';
  END IF;
  
  -- Delete all user content first (in order to avoid foreign key issues)
  
  -- Delete watch party state updated by user
  DELETE FROM public.watch_party_state WHERE updated_by = target_user_id;
  
  -- Delete watch party participants
  DELETE FROM public.watch_party_participants WHERE user_id = target_user_id;
  
  -- Delete watch parties hosted by user
  DELETE FROM public.watch_parties WHERE host_id = target_user_id;
  
  -- Delete user roles
  DELETE FROM public.user_roles WHERE user_id = target_user_id;
  
  -- Delete stream messages
  DELETE FROM public.stream_messages WHERE user_id = target_user_id;
  
  -- Delete live streams
  DELETE FROM public.live_streams WHERE author_id = target_user_id;
  
  -- Delete hotspots
  DELETE FROM public.hotspots WHERE author_id = target_user_id;
  
  -- Delete notifications
  DELETE FROM public.notifications WHERE user_id = target_user_id OR related_user_id = target_user_id;
  
  -- Delete messages
  DELETE FROM public.messages WHERE sender_id = target_user_id OR recipient_id = target_user_id;
  
  -- Delete conversations
  DELETE FROM public.conversations WHERE participant_1 = target_user_id OR participant_2 = target_user_id;
  
  -- Delete follows
  DELETE FROM public.follows WHERE follower_id = target_user_id OR following_id = target_user_id;
  
  -- Delete connections
  DELETE FROM public.connections WHERE requester_id = target_user_id OR recipient_id = target_user_id;
  
  -- Delete comments
  DELETE FROM public.comments WHERE user_id = target_user_id;
  
  -- Delete likes
  DELETE FROM public.likes WHERE user_id = target_user_id;
  
  -- Delete posts
  DELETE FROM public.posts WHERE author_id = target_user_id;
  
  -- Delete profile
  DELETE FROM public.profiles WHERE user_id = target_user_id;
  
  -- Finally delete from auth.users
  DELETE FROM auth.users WHERE id = target_user_id;
  
  RETURN TRUE;
END;
$$;