-- Fix the messages insert policy to include proper WITH CHECK constraint
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;

CREATE POLICY "Users can send messages" ON public.messages
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = sender_id);