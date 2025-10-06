-- Add foreign key constraint to channel_collaborators_display for profiles
ALTER TABLE public.channel_collaborators_display
ADD CONSTRAINT channel_collaborators_display_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Also ensure channel_collaborators has proper foreign key (if missing)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'channel_collaborators_user_id_fkey' 
    AND table_name = 'channel_collaborators'
  ) THEN
    ALTER TABLE public.channel_collaborators
    ADD CONSTRAINT channel_collaborators_user_id_fkey 
    FOREIGN KEY (user_id) 
    REFERENCES auth.users(id) 
    ON DELETE CASCADE;
  END IF;
END $$;