-- Create wellness_conversations table
CREATE TABLE public.wellness_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.wellness_conversations ENABLE ROW LEVEL SECURITY;

-- RLS policies for wellness_conversations
CREATE POLICY "Users can view own conversations"
ON public.wellness_conversations FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own conversations"
ON public.wellness_conversations FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own conversations"
ON public.wellness_conversations FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own conversations"
ON public.wellness_conversations FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_wellness_conversations_updated_at
BEFORE UPDATE ON public.wellness_conversations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create wellness_messages table
CREATE TABLE public.wellness_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.wellness_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.wellness_messages ENABLE ROW LEVEL SECURITY;

-- RLS policies for wellness_messages
CREATE POLICY "Users can view own messages"
ON public.wellness_messages FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own messages"
ON public.wellness_messages FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own messages"
ON public.wellness_messages FOR DELETE
USING (auth.uid() = user_id);

-- Create index for faster message queries
CREATE INDEX idx_wellness_messages_conversation_id ON public.wellness_messages(conversation_id);
CREATE INDEX idx_wellness_messages_created_at ON public.wellness_messages(created_at);

-- Create wellness_suggestions table
CREATE TABLE public.wellness_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.wellness_conversations(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  suggestion_text TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('mindfulness', 'activity', 'social', 'rest', 'reflection', 'other')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'completed')),
  decline_reason TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  feedback_comment TEXT,
  accepted_at TIMESTAMP WITH TIME ZONE,
  declined_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.wellness_suggestions ENABLE ROW LEVEL SECURITY;

-- RLS policies for wellness_suggestions
CREATE POLICY "Users can view own suggestions"
ON public.wellness_suggestions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own suggestions"
ON public.wellness_suggestions FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own suggestions"
ON public.wellness_suggestions FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own suggestions"
ON public.wellness_suggestions FOR DELETE
USING (auth.uid() = user_id);

-- Create indexes for wellness_suggestions
CREATE INDEX idx_wellness_suggestions_user_status ON public.wellness_suggestions(user_id, status);
CREATE INDEX idx_wellness_suggestions_created_at ON public.wellness_suggestions(created_at);

-- Create suggestion_followups table
CREATE TABLE public.suggestion_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suggestion_id UUID NOT NULL REFERENCES public.wellness_suggestions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  response TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.suggestion_followups ENABLE ROW LEVEL SECURITY;

-- RLS policies for suggestion_followups
CREATE POLICY "Users can view own followups"
ON public.suggestion_followups FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own followups"
ON public.suggestion_followups FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own followups"
ON public.suggestion_followups FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own followups"
ON public.suggestion_followups FOR DELETE
USING (auth.uid() = user_id);

-- Create indexes for suggestion_followups
CREATE INDEX idx_suggestion_followups_user_scheduled ON public.suggestion_followups(user_id, scheduled_for);
CREATE INDEX idx_suggestion_followups_suggestion_id ON public.suggestion_followups(suggestion_id);