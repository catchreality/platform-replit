-- Add ai_generated column to posts table
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS ai_generated boolean DEFAULT false;

-- Add allow_advertising column to posts table
ALTER TABLE public.posts ADD COLUMN IF NOT EXISTS allow_advertising boolean DEFAULT false;

-- Create user_bank_details table for payment information
CREATE TABLE IF NOT EXISTS public.user_bank_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_holder_name text NOT NULL,
  account_number text NOT NULL,
  sort_code text NOT NULL,
  bank_name text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS on user_bank_details
ALTER TABLE public.user_bank_details ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_bank_details
CREATE POLICY "Users can view their own bank details"
  ON public.user_bank_details
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bank details"
  ON public.user_bank_details
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bank details"
  ON public.user_bank_details
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bank details"
  ON public.user_bank_details
  FOR DELETE
  USING (auth.uid() = user_id);

-- Add updated_at trigger
CREATE TRIGGER update_user_bank_details_updated_at
  BEFORE UPDATE ON public.user_bank_details
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();