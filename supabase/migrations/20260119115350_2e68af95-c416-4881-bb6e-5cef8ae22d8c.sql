-- ========================================
-- PHASE 1: Medical Enhancements
-- ========================================

-- Backup Schedules for Medical Records & Journals
CREATE TABLE public.backup_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  backup_type TEXT NOT NULL CHECK (backup_type IN ('medical_records', 'journals', 'both')),
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  day_of_week INTEGER CHECK (day_of_week >= 0 AND day_of_week <= 6), -- 0-6 for weekly backups
  day_of_month INTEGER CHECK (day_of_month >= 1 AND day_of_month <= 28), -- 1-28 for monthly backups
  last_backup_at TIMESTAMPTZ,
  next_backup_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  include_attachments BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS for backup_schedules
ALTER TABLE public.backup_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own backup schedules" ON public.backup_schedules
  FOR ALL USING (auth.uid() = user_id);

-- Add records_view_mode to user_settings
ALTER TABLE public.user_settings ADD COLUMN IF NOT EXISTS records_view_mode TEXT DEFAULT 'cards' CHECK (records_view_mode IN ('cards', 'compact'));

-- ========================================
-- PHASE 2: Wellness Social Features
-- ========================================

-- Community Challenges
CREATE TABLE public.community_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  target_count INTEGER NOT NULL,
  target_unit TEXT NOT NULL, -- 'sessions', 'minutes', 'goals', etc.
  badge_reward TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  is_official BOOLEAN DEFAULT false,
  max_participants INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Challenge Participants
CREATE TABLE public.challenge_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID NOT NULL REFERENCES public.community_challenges(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT, -- Anonymous display name option
  current_progress INTEGER DEFAULT 0,
  joined_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  rank INTEGER,
  UNIQUE(challenge_id, user_id)
);

-- Social Settings
CREATE TABLE public.social_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  show_on_leaderboard BOOLEAN DEFAULT false,
  display_name TEXT,
  share_achievements BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User Connections (Friends)
CREATE TABLE public.user_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, friend_id)
);

-- Shared Achievements
CREATE TABLE public.shared_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_type TEXT NOT NULL,
  achievement_data JSONB,
  visibility TEXT DEFAULT 'friends' CHECK (visibility IN ('friends', 'public', 'challenge')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Challenge Templates (Pre-made challenges)
CREATE TABLE public.challenge_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  duration_type TEXT NOT NULL CHECK (duration_type IN ('weekly', 'monthly')),
  target_count INTEGER NOT NULL,
  target_unit TEXT NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  badge_reward TEXT,
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Active Challenge Instances
CREATE TABLE public.active_challenge_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES public.challenge_templates(id),
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT true
);

-- RLS for community tables
ALTER TABLE public.community_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.active_challenge_instances ENABLE ROW LEVEL SECURITY;

-- Challenges visible to all authenticated users
CREATE POLICY "Challenges are viewable by authenticated users" ON public.community_challenges
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create challenges" ON public.community_challenges
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = created_by);

-- Participants visible to challenge members
CREATE POLICY "Participants visible to challenge members" ON public.challenge_participants
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.challenge_participants cp
      WHERE cp.challenge_id = challenge_participants.challenge_id
      AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join challenges" ON public.challenge_participants
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own participation" ON public.challenge_participants
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can leave challenges" ON public.challenge_participants
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Social settings policies
CREATE POLICY "Users can manage own social settings" ON public.social_settings
  FOR ALL USING (auth.uid() = user_id);

-- User connections policies
CREATE POLICY "Users can view own connections" ON public.user_connections
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can create connections" ON public.user_connections
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own connections" ON public.user_connections
  FOR UPDATE TO authenticated USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can delete own connections" ON public.user_connections
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Shared achievements policies
CREATE POLICY "Public achievements are viewable" ON public.shared_achievements
  FOR SELECT TO authenticated USING (
    visibility = 'public' OR
    auth.uid() = user_id OR
    (visibility = 'friends' AND EXISTS (
      SELECT 1 FROM public.user_connections uc
      WHERE uc.status = 'accepted'
      AND ((uc.user_id = auth.uid() AND uc.friend_id = shared_achievements.user_id)
        OR (uc.friend_id = auth.uid() AND uc.user_id = shared_achievements.user_id))
    ))
  );

CREATE POLICY "Users can manage own achievements" ON public.shared_achievements
  FOR ALL USING (auth.uid() = user_id);

-- Challenge templates viewable by all authenticated
CREATE POLICY "Templates are viewable" ON public.challenge_templates
  FOR SELECT TO authenticated USING (true);

-- Active instances viewable by all authenticated
CREATE POLICY "Active instances are viewable" ON public.active_challenge_instances
  FOR SELECT TO authenticated USING (true);

-- ========================================
-- PHASE 2.3: Wellness Plans
-- ========================================

-- Wellness Plan Definitions
CREATE TABLE public.wellness_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  duration_days INTEGER NOT NULL CHECK (duration_days IN (7, 14, 30)),
  category TEXT NOT NULL, -- 'stress', 'sleep', 'mindfulness', 'fitness', etc.
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  image_url TEXT,
  is_official BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Daily tasks within a plan
CREATE TABLE public.wellness_plan_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.wellness_plans(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  tasks JSONB NOT NULL, -- Array of task objects
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User enrollment in plans
CREATE TABLE public.user_wellness_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.wellness_plans(id),
  started_at TIMESTAMPTZ DEFAULT now(),
  current_day INTEGER DEFAULT 1,
  completed_days INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  is_active BOOLEAN DEFAULT true,
  completed_at TIMESTAMPTZ,
  UNIQUE(user_id, plan_id, started_at)
);

-- Daily task completion tracking
CREATE TABLE public.wellness_plan_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_plan_id UUID NOT NULL REFERENCES public.user_wellness_plans(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  task_index INTEGER NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT now(),
  notes TEXT,
  UNIQUE(user_plan_id, day_number, task_index)
);

-- RLS for wellness plans
ALTER TABLE public.wellness_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_plan_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_wellness_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wellness_plan_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Plans are viewable by all authenticated" ON public.wellness_plans
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Plan days are viewable by all authenticated" ON public.wellness_plan_days
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can manage own plan enrollments" ON public.user_wellness_plans
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own plan progress" ON public.wellness_plan_progress
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_wellness_plans uwp
      WHERE uwp.id = wellness_plan_progress.user_plan_id
      AND uwp.user_id = auth.uid()
    )
  );

-- ========================================
-- SEED DATA: Wellness Plans
-- ========================================

-- 7-Day Stress Relief Plan
INSERT INTO public.wellness_plans (id, title, description, duration_days, category, difficulty, is_official)
VALUES (
  'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  '7-Day Stress Relief',
  'A gentle introduction to stress management through daily mindfulness, breathing exercises, and journaling prompts designed to help you find calm.',
  7,
  'stress',
  'beginner',
  true
);

-- Plan days for 7-Day Stress Relief
INSERT INTO public.wellness_plan_days (plan_id, day_number, title, description, tasks) VALUES
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 1, 'Finding Your Breath', 'Begin with simple breathing awareness', '[{"type": "breathing", "duration": 5, "label": "5-minute breathing exercise"}, {"type": "journal", "prompt": "What are 3 things causing you stress right now?", "label": "Stress awareness journal"}]'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 2, 'Body Awareness', 'Notice tension in your body', '[{"type": "body_scan", "duration": 10, "label": "10-minute body scan"}, {"type": "journal", "prompt": "Where do you hold stress in your body?", "label": "Body awareness journal"}]'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 3, 'Grounding Practice', 'Connect with the present moment', '[{"type": "grounding", "duration": 5, "label": "5-4-3-2-1 grounding exercise"}, {"type": "breathing", "duration": 5, "label": "Box breathing practice"}]'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 4, 'Mindful Moments', 'Find peace in everyday activities', '[{"type": "meditation", "duration": 10, "label": "10-minute guided meditation"}, {"type": "journal", "prompt": "Describe a peaceful moment from today", "label": "Gratitude journal"}]'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 5, 'Release & Let Go', 'Practice letting go of tension', '[{"type": "breathing", "duration": 10, "label": "Extended breathing session"}, {"type": "body_scan", "duration": 10, "label": "Tension release body scan"}]'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 6, 'Inner Calm', 'Deepen your practice', '[{"type": "meditation", "duration": 15, "label": "15-minute calm meditation"}, {"type": "journal", "prompt": "What stress-relief techniques work best for you?", "label": "Self-reflection journal"}]'),
('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 7, 'Integration', 'Bring it all together', '[{"type": "breathing", "duration": 5, "label": "Morning breathing"}, {"type": "meditation", "duration": 10, "label": "Closing meditation"}, {"type": "journal", "prompt": "How has your relationship with stress changed this week?", "label": "Final reflection"}]');

-- 30-Day Mindfulness Journey
INSERT INTO public.wellness_plans (id, title, description, duration_days, category, difficulty, is_official)
VALUES (
  'b2c3d4e5-f6a7-8901-bcde-f23456789012',
  '30-Day Mindfulness Journey',
  'A comprehensive month-long program to establish a lasting mindfulness practice. Progress from beginner to confident practitioner.',
  30,
  'mindfulness',
  'intermediate',
  true
);

-- First week of 30-Day Mindfulness (sample)
INSERT INTO public.wellness_plan_days (plan_id, day_number, title, description, tasks) VALUES
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 1, 'Beginning the Journey', 'Your first step into mindfulness', '[{"type": "meditation", "duration": 5, "label": "5-minute intro meditation"}, {"type": "journal", "prompt": "Why are you starting this mindfulness journey?", "label": "Intention setting"}]'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 2, 'Breath as Anchor', 'Using breath as your focus point', '[{"type": "breathing", "duration": 10, "label": "10-minute breath focus"}, {"type": "journal", "prompt": "How did it feel to focus on your breath?", "label": "Experience journal"}]'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 3, 'Present Moment', 'Cultivating presence', '[{"type": "grounding", "duration": 5, "label": "Grounding exercise"}, {"type": "meditation", "duration": 10, "label": "Present moment meditation"}]'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 4, 'Body Mindfulness', 'Awareness through the body', '[{"type": "body_scan", "duration": 15, "label": "Full body scan"}, {"type": "journal", "prompt": "What sensations did you notice?", "label": "Body awareness log"}]'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 5, 'Thought Observation', 'Watching thoughts without judgment', '[{"type": "meditation", "duration": 15, "label": "Thought observation meditation"}, {"type": "journal", "prompt": "What patterns do you notice in your thoughts?", "label": "Thought journal"}]'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 6, 'Emotional Awareness', 'Recognizing and accepting emotions', '[{"type": "meditation", "duration": 10, "label": "Emotion-focused meditation"}, {"type": "journal", "prompt": "What emotions are present for you today?", "label": "Emotion check-in"}]'),
('b2c3d4e5-f6a7-8901-bcde-f23456789012', 7, 'Week 1 Integration', 'Reflecting on your first week', '[{"type": "meditation", "duration": 15, "label": "Extended practice"}, {"type": "journal", "prompt": "What have you learned about yourself this week?", "label": "Weekly reflection"}]');

-- 14-Day Mood Boost
INSERT INTO public.wellness_plans (id, title, description, duration_days, category, difficulty, is_official)
VALUES (
  'c3d4e5f6-a7b8-9012-cdef-345678901234',
  '14-Day Mood Boost',
  'Lift your spirits with a two-week program combining gratitude practices, mood tracking, and uplifting exercises.',
  14,
  'mood',
  'beginner',
  true
);

-- First days of 14-Day Mood Boost (sample)
INSERT INTO public.wellness_plan_days (plan_id, day_number, title, description, tasks) VALUES
('c3d4e5f6-a7b8-9012-cdef-345678901234', 1, 'Gratitude Foundation', 'Start with appreciation', '[{"type": "journal", "prompt": "List 5 things you are grateful for today", "label": "Gratitude list"}, {"type": "mood_log", "label": "Log your current mood"}]'),
('c3d4e5f6-a7b8-9012-cdef-345678901234', 2, 'Joyful Moments', 'Finding joy in small things', '[{"type": "breathing", "duration": 5, "label": "Energizing breathwork"}, {"type": "journal", "prompt": "What brought you joy today?", "label": "Joy journal"}]'),
('c3d4e5f6-a7b8-9012-cdef-345678901234', 3, 'Positive Self-Talk', 'Nurturing inner kindness', '[{"type": "meditation", "duration": 10, "label": "Self-compassion meditation"}, {"type": "journal", "prompt": "Write 3 positive affirmations about yourself", "label": "Affirmations"}]'),
('c3d4e5f6-a7b8-9012-cdef-345678901234', 4, 'Movement & Mood', 'Physical activity for wellbeing', '[{"type": "activity", "duration": 15, "label": "15-minute walk or gentle movement"}, {"type": "mood_log", "label": "Track mood before and after movement"}]'),
('c3d4e5f6-a7b8-9012-cdef-345678901234', 5, 'Connection Day', 'Social wellbeing', '[{"type": "activity", "label": "Reach out to someone you care about"}, {"type": "journal", "prompt": "How did connecting with others make you feel?", "label": "Connection reflection"}]'),
('c3d4e5f6-a7b8-9012-cdef-345678901234', 6, 'Mindful Appreciation', 'Deep gratitude practice', '[{"type": "meditation", "duration": 10, "label": "Loving-kindness meditation"}, {"type": "journal", "prompt": "Write about someone who has positively impacted your life", "label": "Appreciation letter"}]'),
('c3d4e5f6-a7b8-9012-cdef-345678901234', 7, 'Week 1 Celebration', 'Acknowledge your progress', '[{"type": "journal", "prompt": "What positive changes have you noticed this week?", "label": "Progress journal"}, {"type": "meditation", "duration": 10, "label": "Celebration meditation"}]');

-- ========================================
-- SEED DATA: Challenge Templates
-- ========================================

INSERT INTO public.challenge_templates (title, description, category, duration_type, target_count, target_unit, difficulty, badge_reward, is_featured) VALUES
('Weekly Meditation Challenge', 'Complete 7 meditation sessions this week', 'mindfulness', 'weekly', 7, 'sessions', 'beginner', '🧘 Weekly Meditator', true),
('Monthly Mindfulness Master', 'Practice mindfulness for 30 days straight', 'mindfulness', 'monthly', 30, 'sessions', 'advanced', '👑 Mindfulness Master', true),
('Weekly Journal Challenge', 'Write in your journal every day this week', 'journaling', 'weekly', 7, 'entries', 'beginner', '📝 Consistent Writer', false),
('Breathing Focus Week', 'Complete 14 breathing exercises this week', 'breathing', 'weekly', 14, 'sessions', 'intermediate', '🌬️ Breath Master', false),
('Monthly Goal Crusher', 'Complete 20 wellness goals this month', 'goals', 'monthly', 20, 'goals', 'intermediate', '🎯 Goal Crusher', true);