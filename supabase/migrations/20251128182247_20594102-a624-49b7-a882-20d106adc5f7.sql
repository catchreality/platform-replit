-- Update admin_update_user_email function to work with new user_emails table
CREATE OR REPLACE FUNCTION public.admin_update_user_email(target_user_id uuid, new_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if caller is admin
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can update user emails';
  END IF;
  
  -- Update auth.users email (this is the critical part for login)
  UPDATE auth.users
  SET email = new_email,
      raw_user_meta_data = jsonb_set(
        COALESCE(raw_user_meta_data, '{}'::jsonb),
        '{email}',
        to_jsonb(new_email)
      )
  WHERE id = target_user_id;
  
  -- Update user_emails table (not profiles anymore)
  UPDATE public.user_emails
  SET email = new_email
  WHERE user_id = target_user_id;
  
  RETURN TRUE;
END;
$$;