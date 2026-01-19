-- Create mindfulness_sessions table for tracking meditation, breathing, and other mindfulness exercises
CREATE TABLE public.mindfulness_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_type TEXT NOT NULL, -- 'meditation', 'breathing', 'grounding', 'body_scan'
  duration_seconds INTEGER NOT NULL,
  ambient_sound TEXT, -- 'rain', 'ocean', 'forest', null
  notes TEXT,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create mindfulness_streaks table for tracking daily practice and badges
CREATE TABLE public.mindfulness_streaks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_practice_date DATE,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  total_minutes INTEGER NOT NULL DEFAULT 0,
  badges_earned TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.mindfulness_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mindfulness_streaks ENABLE ROW LEVEL SECURITY;

-- RLS policies for mindfulness_sessions
CREATE POLICY "Users can view their own mindfulness sessions" 
ON public.mindfulness_sessions 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own mindfulness sessions" 
ON public.mindfulness_sessions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own mindfulness sessions" 
ON public.mindfulness_sessions 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own mindfulness sessions" 
ON public.mindfulness_sessions 
FOR DELETE 
USING (auth.uid() = user_id);

-- RLS policies for mindfulness_streaks
CREATE POLICY "Users can view their own mindfulness streaks" 
ON public.mindfulness_streaks 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own mindfulness streaks" 
ON public.mindfulness_streaks 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own mindfulness streaks" 
ON public.mindfulness_streaks 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates on mindfulness_streaks
CREATE TRIGGER update_mindfulness_streaks_updated_at
BEFORE UPDATE ON public.mindfulness_streaks
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_mindfulness_sessions_user_id ON public.mindfulness_sessions(user_id);
CREATE INDEX idx_mindfulness_sessions_completed_at ON public.mindfulness_sessions(completed_at);
CREATE INDEX idx_mindfulness_sessions_session_type ON public.mindfulness_sessions(session_type);