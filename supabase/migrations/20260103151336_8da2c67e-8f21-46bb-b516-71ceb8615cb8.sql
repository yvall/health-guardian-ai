-- Add goal_deadline_reminders column to user_settings
ALTER TABLE public.user_settings 
ADD COLUMN IF NOT EXISTS goal_deadline_reminders boolean DEFAULT true;