-- Add optional medical_record_id column to medications table
ALTER TABLE public.medications
ADD COLUMN medical_record_id uuid REFERENCES public.medical_records(id) ON DELETE SET NULL;

-- Create an index for better query performance
CREATE INDEX idx_medications_medical_record_id ON public.medications(medical_record_id);