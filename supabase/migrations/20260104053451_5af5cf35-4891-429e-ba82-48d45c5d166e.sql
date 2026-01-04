-- Add setting for weekly summary notification
ALTER TABLE public.user_settings 
ADD COLUMN IF NOT EXISTS weekly_summary_notification boolean DEFAULT true;