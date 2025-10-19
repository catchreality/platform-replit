-- Add featured fields to posts table
ALTER TABLE posts 
ADD COLUMN featured BOOLEAN DEFAULT false,
ADD COLUMN featured_only BOOLEAN DEFAULT false;

-- Add comment to clarify the usage
COMMENT ON COLUMN posts.featured IS 'Whether this post should appear in the channel featured tab';
COMMENT ON COLUMN posts.featured_only IS 'Whether this post should ONLY appear in featured tab (not in other feeds)';