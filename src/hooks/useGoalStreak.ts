import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { subDays, format, parseISO, startOfDay, isSameDay, differenceInDays } from "date-fns";

export type StreakData = {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
  isActiveToday: boolean;
};

export function useGoalStreak() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["goal_streak", user?.id],
    queryFn: async (): Promise<StreakData> => {
      if (!user) return { currentStreak: 0, longestStreak: 0, lastActivityDate: null, isActiveToday: false };

      // Fetch all goal completion dates and suggestion completion dates
      const [goalsResult, suggestionsResult] = await Promise.all([
        supabase
          .from("wellness_goals")
          .select("updated_at")
          .eq("user_id", user.id)
          .eq("is_completed", true)
          .order("updated_at", { ascending: true }),
        supabase
          .from("wellness_suggestions")
          .select("completed_at")
          .eq("user_id", user.id)
          .eq("status", "completed")
          .not("completed_at", "is", null)
          .order("completed_at", { ascending: true }),
      ]);

      if (goalsResult.error) throw goalsResult.error;
      if (suggestionsResult.error) throw suggestionsResult.error;

      // Collect all activity dates
      const activityDates = new Set<string>();

      goalsResult.data?.forEach((g) => {
        if (g.updated_at) {
          activityDates.add(format(parseISO(g.updated_at), "yyyy-MM-dd"));
        }
      });

      suggestionsResult.data?.forEach((s) => {
        if (s.completed_at) {
          activityDates.add(format(parseISO(s.completed_at), "yyyy-MM-dd"));
        }
      });

      // Sort dates
      const sortedDates = Array.from(activityDates).sort();

      if (sortedDates.length === 0) {
        return { currentStreak: 0, longestStreak: 0, lastActivityDate: null, isActiveToday: false };
      }

      const today = format(new Date(), "yyyy-MM-dd");
      const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");
      const isActiveToday = activityDates.has(today);
      const lastActivityDate = sortedDates[sortedDates.length - 1];

      // Calculate streaks
      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 1;

      // Check if streak is still active (last activity was today or yesterday)
      const isStreakActive = lastActivityDate === today || lastActivityDate === yesterday;

      // Calculate longest streak and current streak
      for (let i = 1; i < sortedDates.length; i++) {
        const prevDate = parseISO(sortedDates[i - 1]);
        const currDate = parseISO(sortedDates[i]);
        const daysDiff = differenceInDays(currDate, prevDate);

        if (daysDiff === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, tempStreak);

      // Calculate current streak (counting back from today or yesterday)
      if (isStreakActive) {
        currentStreak = 1;
        const startFrom = isActiveToday ? today : yesterday;
        let checkDate = format(subDays(parseISO(startFrom), 1), "yyyy-MM-dd");
        
        while (activityDates.has(checkDate)) {
          currentStreak++;
          checkDate = format(subDays(parseISO(checkDate), 1), "yyyy-MM-dd");
        }
      }

      return {
        currentStreak,
        longestStreak,
        lastActivityDate,
        isActiveToday,
      };
    },
    enabled: !!user,
  });
}
