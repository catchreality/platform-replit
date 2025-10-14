-- Add show_on_profile field to channels table
ALTER TABLE public.channels
ADD COLUMN IF NOT EXISTS show_on_profile boolean DEFAULT false;

-- Create index for better performance when querying channels to show on profiles
CREATE INDEX IF NOT EXISTS idx_channels_user_show_profile 
ON public.channels(user_id, show_on_profile) 
WHERE show_on_profile = true;