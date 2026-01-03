-- Add goal_streak_notifications column to user_settings
ALTER TABLE public.user_settings
ADD COLUMN IF NOT EXISTS goal_streak_notifications boolean DEFAULT true;