-- Assign master admin role to Ian Burke
-- This will give full admin access across the entire platform
DO $$
DECLARE
  ian_user_id UUID;
BEGIN
  -- Find Ian Burke's user ID by email
  SELECT id INTO ian_user_id
  FROM auth.users
  WHERE email = 'promovideo1000@gmail.com';
  
  -- If user exists, assign admin role
  IF ian_user_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (ian_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;