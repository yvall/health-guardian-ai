-- Create mood_insights table for AI-generated insights
CREATE TABLE public.mood_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  insight_type TEXT NOT NULL CHECK (insight_type IN ('trigger', 'pattern', 'prediction')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  confidence NUMERIC DEFAULT 0.7,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add mood_predictions_enabled to user_settings
ALTER TABLE public.user_settings 
ADD COLUMN IF NOT EXISTS mood_predictions_enabled BOOLEAN DEFAULT true;

-- Enable RLS on mood_insights
ALTER TABLE public.mood_insights ENABLE ROW LEVEL SECURITY;

-- RLS policies for mood_insights
CREATE POLICY "Users can view own insights" 
ON public.mood_insights 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own insights" 
ON public.mood_insights 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own insights" 
ON public.mood_insights 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_mood_insights_user_type ON public.mood_insights(user_id, insight_type);
CREATE INDEX idx_mood_insights_created ON public.mood_insights(user_id, created_at DESC);