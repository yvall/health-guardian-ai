-- Add gamification columns to user_settings
ALTER TABLE public.user_settings
ADD COLUMN IF NOT EXISTS wellness_points integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS wellness_level integer DEFAULT 1,
ADD COLUMN IF NOT EXISTS weekly_email_digest boolean DEFAULT true;

-- Create wellness_goals table
CREATE TABLE public.wellness_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  target_count INTEGER NOT NULL DEFAULT 1,
  current_count INTEGER NOT NULL DEFAULT 0,
  period TEXT NOT NULL DEFAULT 'weekly',
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  end_date TIMESTAMP WITH TIME ZONE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.wellness_goals ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view own goals" ON public.wellness_goals
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own goals" ON public.wellness_goals
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own goals" ON public.wellness_goals
FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own goals" ON public.wellness_goals
FOR DELETE USING (auth.uid() = user_id);

-- Create trigger for updating updated_at
CREATE TRIGGER update_wellness_goals_updated_at
BEFORE UPDATE ON public.wellness_goals
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();