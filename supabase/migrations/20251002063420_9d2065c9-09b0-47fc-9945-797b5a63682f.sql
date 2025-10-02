-- Create role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles table
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage all roles"
ON public.user_roles
FOR ALL
USING (public.has_role(auth.uid(), 'admin'));

-- Update profiles table policies to allow admin access
DROP POLICY IF EXISTS "Allow profile updates for demo and authenticated users" ON public.profiles;
CREATE POLICY "Users can update own profile or admins can update any"
ON public.profiles
FOR UPDATE
USING (
  (auth.uid() = user_id) OR 
  (auth.uid() IS NULL) OR 
  public.has_role(auth.uid(), 'admin')
);

-- Update posts table policies to allow admin access
DROP POLICY IF EXISTS "Allow post updates for demo and authenticated users" ON public.posts;
CREATE POLICY "Users can update own posts or admins can update any"
ON public.posts
FOR UPDATE
USING (
  (auth.uid() = author_id) OR 
  (auth.uid() IS NULL) OR 
  public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Allow post deletes for demo and authenticated users" ON public.posts;
CREATE POLICY "Users can delete own posts or admins can delete any"
ON public.posts
FOR DELETE
USING (
  (auth.uid() = author_id) OR 
  (auth.uid() IS NULL) OR 
  public.has_role(auth.uid(), 'admin')
);

-- Function to update user email (admin only)
CREATE OR REPLACE FUNCTION public.admin_update_user_email(
  target_user_id UUID,
  new_email TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if caller is admin
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can update user emails';
  END IF;
  
  -- Update profile email
  UPDATE public.profiles
  SET email = new_email
  WHERE user_id = target_user_id;
  
  RETURN TRUE;
END;
$$;

-- Create index for faster role lookups
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);