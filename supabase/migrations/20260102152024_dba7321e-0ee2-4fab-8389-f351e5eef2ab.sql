-- Create table for medical record share links
CREATE TABLE public.medical_record_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  record_id uuid NOT NULL REFERENCES public.medical_records(id) ON DELETE CASCADE,
  share_token text NOT NULL UNIQUE,
  expires_at timestamp with time zone NOT NULL,
  max_accesses integer DEFAULT NULL,
  access_count integer NOT NULL DEFAULT 0,
  recipient_email text,
  recipient_name text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  last_accessed_at timestamp with time zone,
  is_revoked boolean NOT NULL DEFAULT false
);

-- Create index for fast token lookups
CREATE INDEX idx_medical_record_shares_token ON public.medical_record_shares(share_token);
CREATE INDEX idx_medical_record_shares_user_id ON public.medical_record_shares(user_id);
CREATE INDEX idx_medical_record_shares_record_id ON public.medical_record_shares(record_id);

-- Enable RLS
ALTER TABLE public.medical_record_shares ENABLE ROW LEVEL SECURITY;

-- Users can view their own shares
CREATE POLICY "Users can view own shares"
ON public.medical_record_shares
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create shares for their own records
CREATE POLICY "Users can create own shares"
ON public.medical_record_shares
FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND EXISTS (
    SELECT 1 FROM public.medical_records 
    WHERE id = record_id AND user_id = auth.uid()
  )
);

-- Users can update their own shares (for revoking)
CREATE POLICY "Users can update own shares"
ON public.medical_record_shares
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own shares
CREATE POLICY "Users can delete own shares"
ON public.medical_record_shares
FOR DELETE
USING (auth.uid() = user_id);