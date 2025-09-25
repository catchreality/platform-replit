-- Update storage policies to allow demo uploads without authentication

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own banner" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload posts media" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload videos" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;

-- Create new policies that allow demo uploads
CREATE POLICY "Allow avatar uploads for demo users"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Allow banner uploads for demo users"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'banners');

CREATE POLICY "Allow posts media uploads for demo users"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'posts-media');

CREATE POLICY "Allow video uploads for demo users"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'videos');

-- Allow updates for all users (demo and authenticated)
CREATE POLICY "Allow avatar updates for all users"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars');

CREATE POLICY "Allow banner updates for all users"
ON storage.objects FOR UPDATE
USING (bucket_id = 'banners');

-- Allow delete for all users (demo and authenticated)
CREATE POLICY "Allow avatar deletes for all users"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars');

CREATE POLICY "Allow banner deletes for all users"
ON storage.objects FOR DELETE
USING (bucket_id = 'banners');

CREATE POLICY "Allow posts media deletes for all users"
ON storage.objects FOR DELETE
USING (bucket_id = 'posts-media');