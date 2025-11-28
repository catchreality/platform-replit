-- Fix email exposure by moving emails to a separate protected table
-- RLS works at row level, not column level, so we need a separate table for sensitive data

-- Create a new table for user emails with strict RLS (without FK constraint for now)
CREATE TABLE public.user_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  email text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on the new table
ALTER TABLE public.user_emails ENABLE ROW LEVEL SECURITY;

-- Only allow users to see their own email
CREATE POLICY "Users can view only their own email"
ON public.user_emails
FOR SELECT
USING (auth.uid() = user_id);

-- Only allow users to update their own email
CREATE POLICY "Users can update only their own email"
ON public.user_emails
FOR UPDATE
USING (auth.uid() = user_id);

-- Only allow authenticated users to insert their own email
CREATE POLICY "Users can insert their own email"
ON public.user_emails
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Migrate existing emails from profiles to user_emails (only for valid auth users)
INSERT INTO public.user_emails (user_id, email)
SELECT p.user_id, p.email 
FROM public.profiles p
INNER JOIN auth.users u ON p.user_id = u.id
WHERE p.email IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

-- Drop the email column from profiles table
ALTER TABLE public.profiles DROP COLUMN IF EXISTS email;

-- Drop the old problematic policy
DROP POLICY IF EXISTS "Users can view their own email" ON public.profiles;

-- Update the handle_new_user function to also insert into user_emails
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert into profiles
  INSERT INTO public.profiles (user_id, handle, display_name)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'handle', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'handle', SPLIT_PART(NEW.email, '@', 1))
  )
  ON CONFLICT (user_id) DO UPDATE
  SET handle = EXCLUDED.handle,
      display_name = EXCLUDED.display_name;
  
  -- Insert into user_emails
  INSERT INTO public.user_emails (user_id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (user_id) DO UPDATE
  SET email = EXCLUDED.email;
  
  RETURN NEW;
END;
$$;

-- Add trigger for updated_at on user_emails
CREATE TRIGGER update_user_emails_updated_at
BEFORE UPDATE ON public.user_emails
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();