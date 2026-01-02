-- Add record_ids column to support bundling multiple records in a single share link
ALTER TABLE public.medical_record_shares 
ADD COLUMN IF NOT EXISTS record_ids uuid[] DEFAULT NULL;

-- Add owner_email column to store the owner's email for notifications
ALTER TABLE public.medical_record_shares 
ADD COLUMN IF NOT EXISTS owner_email text DEFAULT NULL;

-- Create index for better query performance on record_ids
CREATE INDEX IF NOT EXISTS idx_medical_record_shares_record_ids 
ON public.medical_record_shares USING GIN(record_ids);

-- Update the insert policy to also check ownership of bundled records
DROP POLICY IF EXISTS "Users can create own shares" ON public.medical_record_shares;
CREATE POLICY "Users can create own shares" 
ON public.medical_record_shares 
FOR INSERT 
WITH CHECK (
  (auth.uid() = user_id) AND (
    -- Single record check
    (record_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM medical_records
      WHERE medical_records.id = medical_record_shares.record_id 
      AND medical_records.user_id = auth.uid()
    ))
    OR
    -- Bundle check - all records must belong to user
    (record_ids IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM unnest(record_ids) AS rid
      WHERE NOT EXISTS (
        SELECT 1 FROM medical_records
        WHERE medical_records.id = rid 
        AND medical_records.user_id = auth.uid()
      )
    ))
  )
);