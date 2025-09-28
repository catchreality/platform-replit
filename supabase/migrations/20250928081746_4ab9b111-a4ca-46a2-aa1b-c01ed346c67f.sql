-- Add link_profile column to hotspots table
ALTER TABLE public.hotspots ADD COLUMN link_profile boolean DEFAULT false;