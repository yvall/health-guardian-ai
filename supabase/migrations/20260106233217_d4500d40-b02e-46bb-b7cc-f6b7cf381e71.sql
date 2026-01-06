-- Create table to store emergency QR share tokens
CREATE TABLE public.emergency_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  share_token TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.emergency_shares ENABLE ROW LEVEL SECURITY;

-- Users can only manage their own emergency shares
CREATE POLICY "Users can view their own emergency shares"
ON public.emergency_shares
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own emergency shares"
ON public.emergency_shares
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own emergency shares"
ON public.emergency_shares
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own emergency shares"
ON public.emergency_shares
FOR DELETE
USING (auth.uid() = user_id);

-- Public can read emergency shares by token for viewing
CREATE POLICY "Anyone can read emergency shares by token"
ON public.emergency_shares
FOR SELECT
USING (true);

-- Create function for updated_at trigger
CREATE TRIGGER update_emergency_shares_updated_at
BEFORE UPDATE ON public.emergency_shares
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();