-- Create journal_summary_settings table
CREATE TABLE public.journal_summary_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (frequency IN ('daily', 'weekly', 'biweekly', 'monthly')),
  opt_in BOOLEAN NOT NULL DEFAULT true,
  last_summary_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Create journal_summaries table
CREATE TABLE public.journal_summaries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  journal_count INTEGER NOT NULL DEFAULT 0,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on both tables
ALTER TABLE public.journal_summary_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_summaries ENABLE ROW LEVEL SECURITY;

-- RLS policies for journal_summary_settings
CREATE POLICY "Users can view own summary settings" ON public.journal_summary_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own summary settings" ON public.journal_summary_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own summary settings" ON public.journal_summary_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS policies for journal_summaries
CREATE POLICY "Users can view own summaries" ON public.journal_summaries
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own summaries" ON public.journal_summaries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own summaries" ON public.journal_summaries
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own summaries" ON public.journal_summaries
  FOR DELETE USING (auth.uid() = user_id);

-- Add trigger for updated_at on journal_summary_settings
CREATE TRIGGER update_journal_summary_settings_updated_at
  BEFORE UPDATE ON public.journal_summary_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();