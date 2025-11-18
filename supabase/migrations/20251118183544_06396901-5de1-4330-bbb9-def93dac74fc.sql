-- Create storage bucket for 3D models
INSERT INTO storage.buckets (id, name, public)
VALUES ('models-3d', 'models-3d', true)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for 3D models bucket
CREATE POLICY "Public can view 3D models"
ON storage.objects FOR SELECT
USING (bucket_id = 'models-3d');

CREATE POLICY "Authenticated users can upload 3D models"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'models-3d' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Users can update their own 3D models"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'models-3d' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own 3D models"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'models-3d' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);