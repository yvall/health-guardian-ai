import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type SessionType = 'meditation' | 'breathing' | 'grounding' | 'body_scan';
export type AmbientSound = 'rain' | 'ocean' | 'forest' | null;

export interface MindfulnessSession {
  id: string;
  user_id: string;
  session_type: SessionType;
  duration_seconds: number;
  ambient_sound: AmbientSound;
  notes: string | null;
  completed_at: string;
  created_at: string;
}

export interface MindfulnessStreak {
  id: string;
  user_id: string;
  current_streak: number;
  longest_streak: number;
  last_practice_date: string | null;
  total_sessions: number;
  total_minutes: number;
  badges_earned: string[];
  created_at: string;
  updated_at: string;
}

// Badge definitions
export const MINDFULNESS_BADGES = {
  first_session: { name: "First Session", description: "Completed your first mindfulness session", icon: "🧘" },
  streak_3: { name: "3-Day Streak", description: "Practiced mindfulness 3 days in a row", icon: "🔥" },
  streak_7: { name: "Weekly Warrior", description: "Practiced mindfulness 7 days in a row", icon: "⚡" },
  streak_14: { name: "Fortnight Focus", description: "Practiced mindfulness 14 days in a row", icon: "🌟" },
  streak_30: { name: "Monthly Master", description: "Practiced mindfulness 30 days in a row", icon: "👑" },
  sessions_10: { name: "Getting Started", description: "Completed 10 mindfulness sessions", icon: "🌱" },
  sessions_50: { name: "Dedicated Practitioner", description: "Completed 50 mindfulness sessions", icon: "🌳" },
  sessions_100: { name: "Mindfulness Master", description: "Completed 100 mindfulness sessions", icon: "🏆" },
  minutes_60: { name: "First Hour", description: "Practiced for a total of 60 minutes", icon: "⏱️" },
  minutes_300: { name: "5 Hours", description: "Practiced for a total of 5 hours", icon: "🕐" },
  minutes_600: { name: "10 Hours", description: "Practiced for a total of 10 hours", icon: "🎯" },
} as const;

export type BadgeKey = keyof typeof MINDFULNESS_BADGES;

// Fetch recent mindfulness sessions
export function useMindfulnessSessions(limit = 20) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mindfulness_sessions", user?.id, limit],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("mindfulness_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("completed_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data as MindfulnessSession[];
    },
    enabled: !!user,
  });
}

// Fetch mindfulness stats (grouped by session type)
export function useMindfulnessStats() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mindfulness_stats", user?.id],
    queryFn: async () => {
      if (!user) return null;

      // Get all sessions
      const { data: sessions, error } = await supabase
        .from("mindfulness_sessions")
        .select("*")
        .eq("user_id", user.id);

      if (error) throw error;

      const typedSessions = sessions as MindfulnessSession[];

      // Calculate stats
      const totalSessions = typedSessions.length;
      const totalMinutes = Math.floor(typedSessions.reduce((acc, s) => acc + s.duration_seconds, 0) / 60);

      // Group by session type
      const byType = typedSessions.reduce((acc, s) => {
        if (!acc[s.session_type]) {
          acc[s.session_type] = { count: 0, totalMinutes: 0 };
        }
        acc[s.session_type].count++;
        acc[s.session_type].totalMinutes += Math.floor(s.duration_seconds / 60);
        return acc;
      }, {} as Record<string, { count: number; totalMinutes: number }>);

      // Sessions this week
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const thisWeek = typedSessions.filter(s => new Date(s.completed_at) >= weekAgo).length;

      return { totalSessions, totalMinutes, byType, thisWeek };
    },
    enabled: !!user,
  });
}

// Fetch mindfulness streak data
export function useMindfulnessStreak() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mindfulness_streak", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from("mindfulness_streaks")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as MindfulnessStreak | null;
    },
    enabled: !!user,
  });
}

// Log a completed mindfulness session
export function useLogMindfulnessSession() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sessionType,
      durationSeconds,
      ambientSound,
      notes,
    }: {
      sessionType: SessionType;
      durationSeconds: number;
      ambientSound?: AmbientSound;
      notes?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      // Insert the session
      const { data: session, error } = await supabase
        .from("mindfulness_sessions")
        .insert({
          user_id: user.id,
          session_type: sessionType,
          duration_seconds: durationSeconds,
          ambient_sound: ambientSound || null,
          notes: notes || null,
        })
        .select()
        .single();

      if (error) throw error;

      // Update streak data
      const today = new Date().toISOString().split('T')[0];
      
      // Get current streak data
      const { data: currentStreak } = await supabase
        .from("mindfulness_streaks")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      let newStreak: Partial<MindfulnessStreak>;
      const newBadges: string[] = [];

      if (currentStreak) {
        // Calculate streak
        const lastPractice = currentStreak.last_practice_date;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        let streak = currentStreak.current_streak;
        if (lastPractice === today) {
          // Already practiced today, no streak change
        } else if (lastPractice === yesterdayStr) {
          // Continued streak
          streak = currentStreak.current_streak + 1;
        } else {
          // Streak broken or first day
          streak = 1;
        }

        const longest = Math.max(streak, currentStreak.longest_streak);
        const totalSessions = currentStreak.total_sessions + 1;
        const totalMinutes = currentStreak.total_minutes + Math.floor(durationSeconds / 60);
        const existingBadges = currentStreak.badges_earned || [];

        // Check for new badges
        if (!existingBadges.includes('first_session')) newBadges.push('first_session');
        if (streak >= 3 && !existingBadges.includes('streak_3')) newBadges.push('streak_3');
        if (streak >= 7 && !existingBadges.includes('streak_7')) newBadges.push('streak_7');
        if (streak >= 14 && !existingBadges.includes('streak_14')) newBadges.push('streak_14');
        if (streak >= 30 && !existingBadges.includes('streak_30')) newBadges.push('streak_30');
        if (totalSessions >= 10 && !existingBadges.includes('sessions_10')) newBadges.push('sessions_10');
        if (totalSessions >= 50 && !existingBadges.includes('sessions_50')) newBadges.push('sessions_50');
        if (totalSessions >= 100 && !existingBadges.includes('sessions_100')) newBadges.push('sessions_100');
        if (totalMinutes >= 60 && !existingBadges.includes('minutes_60')) newBadges.push('minutes_60');
        if (totalMinutes >= 300 && !existingBadges.includes('minutes_300')) newBadges.push('minutes_300');
        if (totalMinutes >= 600 && !existingBadges.includes('minutes_600')) newBadges.push('minutes_600');

        newStreak = {
          current_streak: streak,
          longest_streak: longest,
          last_practice_date: today,
          total_sessions: totalSessions,
          total_minutes: totalMinutes,
          badges_earned: [...existingBadges, ...newBadges],
        };

        await supabase
          .from("mindfulness_streaks")
          .update(newStreak)
          .eq("user_id", user.id);
      } else {
        // First session ever
        newBadges.push('first_session');
        const totalMinutes = Math.floor(durationSeconds / 60);
        if (totalMinutes >= 60) newBadges.push('minutes_60');

        const insertData = {
          user_id: user.id,
          current_streak: 1,
          longest_streak: 1,
          last_practice_date: today,
          total_sessions: 1,
          total_minutes: totalMinutes,
          badges_earned: newBadges,
        };

        await supabase
          .from("mindfulness_streaks")
          .insert(insertData);
      }

      return { session, newBadges };
    },
    onSuccess: ({ newBadges }) => {
      queryClient.invalidateQueries({ queryKey: ["mindfulness_sessions"] });
      queryClient.invalidateQueries({ queryKey: ["mindfulness_streak"] });
      queryClient.invalidateQueries({ queryKey: ["mindfulness_stats"] });

      // Show toast for new badges
      if (newBadges.length > 0) {
        newBadges.forEach(badgeKey => {
          const badge = MINDFULNESS_BADGES[badgeKey as BadgeKey];
          if (badge) {
            toast.success(`${badge.icon} Badge earned: ${badge.name}!`, {
              description: badge.description,
            });
          }
        });
      }
    },
  });
}
