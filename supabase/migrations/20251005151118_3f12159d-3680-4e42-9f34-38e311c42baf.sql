-- Update channels RLS policies to allow admins to update and delete any channel

-- Drop existing update policy
DROP POLICY IF EXISTS "Users can update their own channels" ON public.channels;

-- Create new update policy with admin override
CREATE POLICY "Users can update their own channels or admins can update any"
ON public.channels
FOR UPDATE
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Drop existing delete policy
DROP POLICY IF EXISTS "Users can delete their own channels" ON public.channels;

-- Create new delete policy with admin override
CREATE POLICY "Users can delete their own channels or admins can delete any"
ON public.channels
FOR DELETE
USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));