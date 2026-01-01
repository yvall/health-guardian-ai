-- Add birth detail fields to profiles table for HD calculation
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS birth_time TIME,
ADD COLUMN IF NOT EXISTS birth_location TEXT,
ADD COLUMN IF NOT EXISTS birth_timezone TEXT;

-- Create user_hd_profiles table to store calculated HD data
CREATE TABLE public.user_hd_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  hd_type TEXT NOT NULL, -- 'Generator', 'Projector', 'Manifestor', 'Manifesting Generator', 'Reflector'
  authority TEXT, -- 'Emotional', 'Sacral', 'Splenic', 'Ego', 'Self-Projected', 'Mental', 'None'
  profile TEXT, -- '1/3', '2/4', '3/5', '4/6', '5/1', '6/2', etc.
  definition TEXT, -- 'Single', 'Split', 'Triple Split', 'Quadruple Split', 'None'
  strategy TEXT, -- 'To Respond', 'Wait for Invitation', 'Inform', 'Wait Lunar Cycle'
  raw_chart JSONB, -- Full calculation data for future use
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_hd_profiles ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_hd_profiles
CREATE POLICY "Users can view own HD profile" 
ON public.user_hd_profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own HD profile" 
ON public.user_hd_profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own HD profile" 
ON public.user_hd_profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own HD profile" 
ON public.user_hd_profiles 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_user_hd_profiles_updated_at
BEFORE UPDATE ON public.user_hd_profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();