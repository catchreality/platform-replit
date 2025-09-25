-- First, drop ALL existing INSERT/UPDATE/DELETE policies for storage.objects
DROP POLICY IF EXISTS "Allow avatar uploads for demo users" ON storage.objects;
DROP POLICY IF EXISTS "Allow banner uploads for demo users" ON storage.objects;
DROP POLICY IF EXISTS "Allow posts media uploads for demo users" ON storage.objects;
DROP POLICY IF EXISTS "Allow video uploads for demo users" ON storage.objects;
DROP POLICY IF EXISTS "Allow avatar updates for all users" ON storage.objects;
DROP POLICY IF EXISTS "Allow banner updates for all users" ON storage.objects;
DROP POLICY IF EXISTS "Allow avatar deletes for all users" ON storage.objects;
DROP POLICY IF EXISTS "Allow banner deletes for all users" ON storage.objects;
DROP POLICY IF EXISTS "Allow posts media deletes for all users" ON storage.objects;

-- Create simple policies that allow all uploads without authentication for demo use
CREATE POLICY "Demo avatar uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Demo banner uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'banners');

CREATE POLICY "Demo posts media uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'posts-media');

CREATE POLICY "Demo video uploads"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'videos');

-- Allow updates and deletes for all buckets
CREATE POLICY "Demo avatar updates"
ON storage.objects FOR UPDATE
USING (bucket_id = 'avatars');

CREATE POLICY "Demo banner updates"
ON storage.objects FOR UPDATE
USING (bucket_id = 'banners');

CREATE POLICY "Demo avatar deletes"
ON storage.objects FOR DELETE
USING (bucket_id = 'avatars');

CREATE POLICY "Demo banner deletes"
ON storage.objects FOR DELETE
USING (bucket_id = 'banners');

CREATE POLICY "Demo posts media deletes"
ON storage.objects FOR DELETE
USING (bucket_id = 'posts-media');