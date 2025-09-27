-- Create hotspots table for spatial content
CREATE TABLE public.hotspots (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lat DECIMAL(10,8) NOT NULL,
  lng DECIMAL(11,8) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content_type TEXT NOT NULL DEFAULT 'image',
  media_url TEXT,
  color TEXT DEFAULT '#00FFFF',
  is_360 BOOLEAN DEFAULT false,
  author_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.hotspots ENABLE ROW LEVEL SECURITY;

-- Create policies for hotspot access
CREATE POLICY "Hotspots are viewable by everyone" 
ON public.hotspots 
FOR SELECT 
USING (true);

CREATE POLICY "Allow hotspot creation for demo and authenticated users" 
ON public.hotspots 
FOR INSERT 
WITH CHECK ((auth.uid() = author_id) OR ((auth.uid() IS NULL) AND (author_id IN (SELECT profiles.user_id FROM profiles))));

CREATE POLICY "Allow hotspot updates for demo and authenticated users" 
ON public.hotspots 
FOR UPDATE 
USING ((auth.uid() = author_id) OR ((auth.uid() IS NULL) AND (author_id IN (SELECT profiles.user_id FROM profiles))));

CREATE POLICY "Allow hotspot deletes for demo and authenticated users" 
ON public.hotspots 
FOR DELETE 
USING ((auth.uid() = author_id) OR ((auth.uid() IS NULL) AND (author_id IN (SELECT profiles.user_id FROM profiles))));

-- Create function to update timestamps
CREATE TRIGGER update_hotspots_updated_at
BEFORE UPDATE ON public.hotspots
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();