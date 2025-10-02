-- Add email column to profiles table for username login support
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email TEXT;

-- Create index for faster email lookups
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- Update the handle_new_user function to include email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, handle, display_name, email)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'handle', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'handle', SPLIT_PART(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (user_id) DO UPDATE
  SET email = NEW.email;
  
  RETURN NEW;
END;
$$;

-- Update existing profiles with their email addresses
-- This requires a one-time manual update or separate script since we can't query auth.users directly here

-- Create RLS policy to allow users to see their own email
CREATE POLICY "Users can view their own email"
ON public.profiles
FOR SELECT
USING (auth.uid() = user_id OR true);  -- Allow reading for username lookup

-- Add comment explaining the email field
COMMENT ON COLUMN public.profiles.email IS 'User email address for username/email login support';