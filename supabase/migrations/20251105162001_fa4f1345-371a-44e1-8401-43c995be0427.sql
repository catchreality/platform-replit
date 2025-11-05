-- Allow admins to delete any live stream
CREATE POLICY "Admins can delete any live stream"
ON public.live_streams
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Allow stream authors to delete their own streams
CREATE POLICY "Authors can delete their own streams"
ON public.live_streams
FOR DELETE
TO authenticated
USING (auth.uid() = author_id);