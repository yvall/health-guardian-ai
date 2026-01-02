-- Add deleted_at column to medical_records for soft delete / recycle bin functionality
ALTER TABLE public.medical_records 
ADD COLUMN deleted_at TIMESTAMPTZ DEFAULT NULL;