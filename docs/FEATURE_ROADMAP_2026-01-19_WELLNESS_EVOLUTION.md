# 🌟 Wellness Evolution Feature Roadmap
**Document Created:** January 19, 2026  
**Project:** DocuCare Mate  
**Version:** 2.0

---

## 📋 Executive Summary

This document outlines the comprehensive implementation plan for the next major feature set focused on enhancing medical record management and creating a robust social wellness ecosystem. The features are organized into three main categories: **Medical Enhancements**, **Wellness Social Features**, and **Mindfulness Analytics**.

---

## 🏥 PHASE 1: Medical Enhancements

### 1.1 Automatic Email Backups for Medical Records & Journals

**Priority:** High  
**Estimated Effort:** Medium  
**Dependencies:** Resend API (already configured)

#### Description
Allow users to schedule automatic email backups of their medical records and journals on a configurable schedule (daily, weekly, monthly).

#### Database Changes
```sql
CREATE TABLE public.backup_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  backup_type TEXT NOT NULL CHECK (backup_type IN ('medical_records', 'journals', 'both')),
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  day_of_week INTEGER, -- 0-6 for weekly backups
  day_of_month INTEGER, -- 1-28 for monthly backups
  last_backup_at TIMESTAMPTZ,
  next_backup_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  include_attachments BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.backup_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own backup schedules" ON public.backup_schedules
  FOR ALL USING (auth.uid() = user_id);
```

#### Edge Functions Required
- `scheduled-backup-trigger` - Cron job to check and execute pending backups
- `generate-backup-email` - Creates PDF/JSON export and sends via Resend

#### UI Components
- `BackupScheduleSettings.tsx` - Settings page component
- `BackupHistoryList.tsx` - View past backups and status

#### Implementation Steps
1. Create database migration for `backup_schedules` table
2. Create edge function `scheduled-backup-trigger` with cron schedule
3. Create edge function `generate-backup-email` for PDF generation and email
4. Add UI in Settings page under a new "Backups" tab
5. Add backup history viewing capability
6. Test email delivery with various record sizes

---

### 1.2 Compact View Toggle for Medical Records

**Priority:** Medium  
**Estimated Effort:** Low  
**Dependencies:** None

#### Description
Add a toggle button to switch between the current card view and a compact list view showing only titles, dates, and record types for quick scanning.

#### Database Changes
None required - view preference stored in localStorage or user_settings

#### UI Components
- Update `Records.tsx` page with view toggle
- Create `RecordListItem.tsx` for compact view rows
- Add view preference to `user_settings` table (optional)

#### Implementation Steps
1. Add `records_view_mode` column to `user_settings` (optional, can use localStorage)
2. Create `RecordListItem.tsx` compact component
3. Add toggle button UI (grid/list icons)
4. Implement view switching logic with smooth transition
5. Persist user preference

---

## 🏆 PHASE 2: Wellness Social Features

### 2.1 Web Push Notifications

**Priority:** High  
**Estimated Effort:** High  
**Dependencies:** Web Push API, Service Worker

#### Description
Implement browser push notifications for weekly summaries, goal reminders, and achievement celebrations using the Web Push API.

#### Database Changes
```sql
CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own push subscriptions" ON public.push_subscriptions
  FOR ALL USING (auth.uid() = user_id);
```

#### Secrets Required
- `VAPID_PUBLIC_KEY` - For web push authentication
- `VAPID_PRIVATE_KEY` - For signing push messages

#### Edge Functions Required
- `send-push-notification` - Sends push notifications to subscribed users

#### Implementation Steps
1. Generate VAPID keys and store as secrets
2. Create `push_subscriptions` table
3. Update service worker (`sw.js`) to handle push events
4. Create `usePushNotifications` hook for subscription management
5. Create edge function for sending notifications
6. Integrate with weekly summary and goal reminder systems
7. Add notification preferences in Settings

---

### 2.2 Wellness Leaderboard & Community Challenges

**Priority:** Medium  
**Estimated Effort:** High  
**Dependencies:** User profiles, privacy considerations

#### Description
Create a community leaderboard where users can optionally participate in wellness challenges and see how they rank among other participants.

#### Database Changes
```sql
-- Community challenges table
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

-- User participation in challenges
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

-- User social settings
CREATE TABLE public.social_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  show_on_leaderboard BOOLEAN DEFAULT false,
  display_name TEXT,
  share_achievements BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Achievement sharing/friend connections
CREATE TABLE public.user_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, friend_id)
);

-- Shared achievements
CREATE TABLE public.shared_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_type TEXT NOT NULL,
  achievement_data JSONB,
  visibility TEXT DEFAULT 'friends' CHECK (visibility IN ('friends', 'public', 'challenge')),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies (privacy-focused)
ALTER TABLE public.community_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_achievements ENABLE ROW LEVEL SECURITY;

-- Challenges visible to all authenticated users
CREATE POLICY "Challenges are viewable by authenticated users" ON public.community_challenges
  FOR SELECT TO authenticated USING (true);

-- Participants visible only to other participants in same challenge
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
```

#### UI Components
- `CommunityHub.tsx` - Main community page
- `LeaderboardWidget.tsx` - Leaderboard display
- `ChallengeCard.tsx` - Individual challenge display
- `JoinChallengeDialog.tsx` - Challenge enrollment
- `AchievementShareDialog.tsx` - Share achievements
- `FriendsManager.tsx` - Manage connections

#### Implementation Steps
1. Create database migrations for all social tables
2. Create `SocialSettings.tsx` for privacy controls
3. Build `CommunityHub` page with challenge discovery
4. Implement leaderboard with privacy-respecting queries
5. Add achievement sharing functionality
6. Create friend connection system
7. Add challenge progress tracking
8. Implement badge rewards for challenge completion

---

### 2.3 Weekly/Monthly Goal Challenge System

**Priority:** Medium  
**Estimated Effort:** Medium  
**Dependencies:** Phase 2.2 tables

#### Description
Pre-made challenges that users can join with specific timeframes (weekly reset on Mondays, monthly reset on 1st).

#### Additional Database Changes
```sql
-- Pre-made challenge templates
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

-- Active instances of templates
CREATE TABLE public.active_challenge_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID REFERENCES public.challenge_templates(id),
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN DEFAULT true
);
```

#### Implementation Steps
1. Create challenge templates table with seed data
2. Build automatic challenge instance creation (cron job)
3. Create challenge discovery UI with filters
4. Implement join/leave functionality
5. Add progress tracking integration with existing goals
6. Create end-of-challenge summary and rewards

---

### 2.4 Customizable Wellness Plans (7-day/30-day)

**Priority:** High  
**Estimated Effort:** High  
**Dependencies:** None

#### Description
Structured wellness programs that users can follow with daily tasks, combining mindfulness, journaling, and health goals.

#### Database Changes
```sql
-- Wellness plan definitions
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
  -- Example: [{"type": "meditation", "duration": 10}, {"type": "journal", "prompt": "..."}]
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

-- RLS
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
```

#### UI Components
- `WellnessPlansPage.tsx` - Plan discovery page
- `PlanCard.tsx` - Plan preview card
- `PlanDetailView.tsx` - Full plan view with day breakdown
- `ActivePlanWidget.tsx` - Dashboard widget for active plan
- `DailyTaskList.tsx` - Today's tasks from active plan
- `PlanProgressTracker.tsx` - Visual progress indicator

#### Seed Data (Example Plans)
1. **7-Day Stress Relief** - Daily meditation, breathing exercises, journaling prompts
2. **30-Day Mindfulness Journey** - Progressive meditation practice
3. **7-Day Sleep Improvement** - Evening routines, sleep hygiene tips
4. **14-Day Mood Boost** - Gratitude journaling, mood tracking, exercise goals
5. **30-Day Wellness Reset** - Comprehensive health improvement

#### Implementation Steps
1. Create database migrations for plan tables
2. Create seed data for official plans
3. Build plan discovery page with filters
4. Implement plan enrollment system
5. Create daily task tracking UI
6. Add reminder notifications for daily tasks
7. Implement plan completion rewards
8. Add plan progress to Monthly Wellness Report

---

## 📊 PHASE 3: Mindfulness Analytics

### 3.1 Dedicated Mindfulness Statistics Page

**Priority:** Medium  
**Estimated Effort:** Medium  
**Dependencies:** `mindfulness_sessions` and `mindfulness_streaks` tables (already created)

#### Description
A comprehensive statistics page showing detailed practice history with charts, trends, and insights.

#### UI Components
- `MindfulnessStats.tsx` - Main statistics page
- `PracticeHistoryChart.tsx` - Line/bar chart of sessions over time
- `SessionTypeBreakdown.tsx` - Pie chart of session types
- `WeeklyHeatmap.tsx` - GitHub-style heatmap of practice days
- `PersonalRecords.tsx` - Longest streak, most sessions, etc.
- `MonthlyComparison.tsx` - Month-over-month comparison
- `InsightsPanel.tsx` - AI-generated practice insights

#### Charts/Visualizations
1. **Practice History** - Line chart showing minutes/sessions per day/week/month
2. **Session Type Distribution** - Pie chart (meditation, breathing, grounding, body scan)
3. **Weekly Activity Heatmap** - Calendar heatmap showing practice intensity
4. **Time of Day Analysis** - When user typically practices
5. **Streak History** - Visual timeline of streaks
6. **Progress Trends** - Average session duration over time

#### Implementation Steps
1. Create `MindfulnessStats.tsx` page
2. Add route `/mindfulness/stats`
3. Build individual chart components using Recharts
4. Create data aggregation queries/hooks
5. Add navigation from Mindfulness page
6. Implement date range filters
7. Add export/share functionality for stats

---

## 🗓️ Implementation Timeline

### Sprint 1 (Week 1-2): Foundation
- [ ] Compact view for medical records
- [ ] Push notification infrastructure
- [ ] Basic mindfulness stats page

### Sprint 2 (Week 3-4): Core Features
- [ ] Email backup scheduling
- [ ] Wellness plans database & UI
- [ ] Enhanced mindfulness charts

### Sprint 3 (Week 5-6): Social Features
- [ ] Community challenges database
- [ ] Leaderboard implementation
- [ ] Social settings & privacy

### Sprint 4 (Week 7-8): Polish & Integration
- [ ] Friend connections
- [ ] Achievement sharing
- [ ] Challenge templates & instances
- [ ] Integration testing

---

## 📁 File Structure (New Files)

```
src/
├── pages/
│   ├── CommunityHub.tsx
│   ├── WellnessPlans.tsx
│   ├── MindfulnessStats.tsx
│   └── PlanDetail.tsx
├── components/
│   ├── community/
│   │   ├── LeaderboardWidget.tsx
│   │   ├── ChallengeCard.tsx
│   │   ├── JoinChallengeDialog.tsx
│   │   └── AchievementShareDialog.tsx
│   ├── plans/
│   │   ├── PlanCard.tsx
│   │   ├── ActivePlanWidget.tsx
│   │   ├── DailyTaskList.tsx
│   │   └── PlanProgressTracker.tsx
│   ├── records/
│   │   └── RecordListItem.tsx
│   ├── settings/
│   │   ├── BackupScheduleSettings.tsx
│   │   └── SocialSettings.tsx
│   └── mindfulness/
│       ├── PracticeHistoryChart.tsx
│       ├── SessionTypeBreakdown.tsx
│       ├── WeeklyHeatmap.tsx
│       └── PersonalRecords.tsx
├── hooks/
│   ├── useBackupSchedule.ts
│   ├── usePushNotifications.ts
│   ├── useCommunity.ts
│   ├── useWellnessPlans.ts
│   └── useMindfulnessStats.ts
supabase/
└── functions/
    ├── scheduled-backup-trigger/
    ├── generate-backup-email/
    └── send-push-notification/
```

---

## 🔐 Security Considerations

1. **Privacy by Default** - All social features are opt-in
2. **Anonymous Participation** - Users can use display names on leaderboards
3. **Data Minimization** - Only share necessary data for challenges
4. **Friend Verification** - Require acceptance for friend connections
5. **Rate Limiting** - Prevent abuse of social features
6. **RLS Policies** - Strict row-level security on all tables

---

## 📝 Notes

- All features should integrate with existing Human Design personalization
- Push notifications should respect user's quiet hours
- Wellness plans should adapt to user's HD type for recommendations
- Community features should have moderation capabilities for future scaling

---

*Document maintained by: Development Team*  
*Last Updated: January 19, 2026*
