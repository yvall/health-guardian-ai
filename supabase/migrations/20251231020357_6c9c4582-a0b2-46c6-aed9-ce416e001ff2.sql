-- Add emergency contact fields to profiles table
ALTER TABLE public.profiles
ADD COLUMN emergency_contact_name text,
ADD COLUMN emergency_contact_phone text;