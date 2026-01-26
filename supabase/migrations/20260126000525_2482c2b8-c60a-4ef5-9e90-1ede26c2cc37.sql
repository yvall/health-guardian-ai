-- Add column to store AI recovery predictions
ALTER TABLE public.medical_records
ADD COLUMN ai_prediction TEXT,
ADD COLUMN ai_prediction_generated_at TIMESTAMP WITH TIME ZONE;