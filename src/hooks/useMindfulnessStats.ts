import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { MindfulnessSession, SessionType } from "./useMindfulnessSessions";
import { startOfWeek, startOfMonth, subDays, subMonths, format, eachDayOfInterval, parseISO } from "date-fns";

export interface DailyStats {
  date: string;
  sessions: number;
  minutes: number;
}

export interface SessionTypeStats {
  type: SessionType;
  count: number;
  minutes: number;
  percentage: number;
}

export interface WeeklyHeatmapData {
  date: string;
  count: number;
  intensity: 0 | 1 | 2 | 3 | 4; // 0 = none, 4 = highest
}

export interface TimeOfDayStats {
  hour: number;
  label: string;
  count: number;
}

export interface MindfulnessStatsData {
  totalSessions: number;
  totalMinutes: number;
  averageSessionMinutes: number;
  thisWeekSessions: number;
  thisMonthSessions: number;
  lastMonthSessions: number;
  dailyStats: DailyStats[];
  sessionTypeStats: SessionTypeStats[];
  weeklyHeatmap: WeeklyHeatmapData[];
  timeOfDayStats: TimeOfDayStats[];
  longestSession: number;
  shortestSession: number;
  favoriteType: SessionType | null;
  weekOverWeekChange: number;
  monthOverMonthChange: number;
}

export function useMindfulnessDetailedStats(days = 90) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mindfulness_detailed_stats", user?.id, days],
    queryFn: async (): Promise<MindfulnessStatsData | null> => {
      if (!user) return null;

      const startDate = subDays(new Date(), days);

      const { data: sessions, error } = await supabase
        .from("mindfulness_sessions")
        .select("*")
        .eq("user_id", user.id)
        .gte("completed_at", startDate.toISOString())
        .order("completed_at", { ascending: true });

      if (error) throw error;

      const typedSessions = sessions as MindfulnessSession[];

      if (typedSessions.length === 0) {
        return {
          totalSessions: 0,
          totalMinutes: 0,
          averageSessionMinutes: 0,
          thisWeekSessions: 0,
          thisMonthSessions: 0,
          lastMonthSessions: 0,
          dailyStats: [],
          sessionTypeStats: [],
          weeklyHeatmap: [],
          timeOfDayStats: [],
          longestSession: 0,
          shortestSession: 0,
          favoriteType: null,
          weekOverWeekChange: 0,
          monthOverMonthChange: 0,
        };
      }

      // Calculate basic stats
      const totalSessions = typedSessions.length;
      const totalMinutes = Math.floor(
        typedSessions.reduce((acc, s) => acc + s.duration_seconds, 0) / 60
      );
      const averageSessionMinutes = totalMinutes / totalSessions;

      // Time-based filtering
      const now = new Date();
      const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
      const thisMonthStart = startOfMonth(now);
      const lastMonthStart = startOfMonth(subMonths(now, 1));
      const lastMonthEnd = startOfMonth(now);
      const twoWeeksAgo = subDays(thisWeekStart, 7);

      const thisWeekSessions = typedSessions.filter(
        (s) => new Date(s.completed_at) >= thisWeekStart
      ).length;

      const lastWeekSessions = typedSessions.filter(
        (s) =>
          new Date(s.completed_at) >= twoWeeksAgo &&
          new Date(s.completed_at) < thisWeekStart
      ).length;

      const thisMonthSessions = typedSessions.filter(
        (s) => new Date(s.completed_at) >= thisMonthStart
      ).length;

      const lastMonthSessions = typedSessions.filter(
        (s) =>
          new Date(s.completed_at) >= lastMonthStart &&
          new Date(s.completed_at) < lastMonthEnd
      ).length;

      // Week over week change
      const weekOverWeekChange =
        lastWeekSessions > 0
          ? ((thisWeekSessions - lastWeekSessions) / lastWeekSessions) * 100
          : thisWeekSessions > 0
          ? 100
          : 0;

      // Month over month change
      const monthOverMonthChange =
        lastMonthSessions > 0
          ? ((thisMonthSessions - lastMonthSessions) / lastMonthSessions) * 100
          : thisMonthSessions > 0
          ? 100
          : 0;

      // Daily stats
      const dailyMap = new Map<string, { sessions: number; minutes: number }>();
      typedSessions.forEach((s) => {
        const date = format(parseISO(s.completed_at), "yyyy-MM-dd");
        const current = dailyMap.get(date) || { sessions: 0, minutes: 0 };
        dailyMap.set(date, {
          sessions: current.sessions + 1,
          minutes: current.minutes + Math.floor(s.duration_seconds / 60),
        });
      });

      const dailyStats: DailyStats[] = Array.from(dailyMap.entries()).map(
        ([date, stats]) => ({
          date,
          ...stats,
        })
      );

      // Session type stats
      const typeMap = new Map<SessionType, { count: number; minutes: number }>();
      typedSessions.forEach((s) => {
        const current = typeMap.get(s.session_type) || { count: 0, minutes: 0 };
        typeMap.set(s.session_type, {
          count: current.count + 1,
          minutes: current.minutes + Math.floor(s.duration_seconds / 60),
        });
      });

      const sessionTypeStats: SessionTypeStats[] = Array.from(
        typeMap.entries()
      ).map(([type, stats]) => ({
        type,
        count: stats.count,
        minutes: stats.minutes,
        percentage: (stats.count / totalSessions) * 100,
      }));

      // Favorite type
      const favoriteType =
        sessionTypeStats.length > 0
          ? sessionTypeStats.reduce((a, b) => (a.count > b.count ? a : b)).type
          : null;

      // Weekly heatmap (last 12 weeks)
      const heatmapStart = subDays(now, 84);
      const allDays = eachDayOfInterval({ start: heatmapStart, end: now });
      const heatmapMap = new Map<string, number>();
      typedSessions.forEach((s) => {
        const date = format(parseISO(s.completed_at), "yyyy-MM-dd");
        heatmapMap.set(date, (heatmapMap.get(date) || 0) + 1);
      });

      const maxCount = Math.max(...Array.from(heatmapMap.values()), 1);
      const weeklyHeatmap: WeeklyHeatmapData[] = allDays.map((day) => {
        const date = format(day, "yyyy-MM-dd");
        const count = heatmapMap.get(date) || 0;
        const intensity =
          count === 0
            ? 0
            : count <= maxCount * 0.25
            ? 1
            : count <= maxCount * 0.5
            ? 2
            : count <= maxCount * 0.75
            ? 3
            : 4;
        return { date, count, intensity: intensity as 0 | 1 | 2 | 3 | 4 };
      });

      // Time of day stats
      const hourMap = new Map<number, number>();
      typedSessions.forEach((s) => {
        const hour = parseISO(s.completed_at).getHours();
        hourMap.set(hour, (hourMap.get(hour) || 0) + 1);
      });

      const getTimeLabel = (hour: number): string => {
        if (hour >= 5 && hour < 12) return "Morning";
        if (hour >= 12 && hour < 17) return "Afternoon";
        if (hour >= 17 && hour < 21) return "Evening";
        return "Night";
      };

      const timeOfDayStats: TimeOfDayStats[] = Array.from(hourMap.entries())
        .map(([hour, count]) => ({
          hour,
          label: getTimeLabel(hour),
          count,
        }))
        .sort((a, b) => a.hour - b.hour);

      // Session duration stats
      const durations = typedSessions.map((s) => s.duration_seconds / 60);
      const longestSession = Math.max(...durations);
      const shortestSession = Math.min(...durations);

      return {
        totalSessions,
        totalMinutes,
        averageSessionMinutes,
        thisWeekSessions,
        thisMonthSessions,
        lastMonthSessions,
        dailyStats,
        sessionTypeStats,
        weeklyHeatmap,
        timeOfDayStats,
        longestSession,
        shortestSession,
        favoriteType,
        weekOverWeekChange,
        monthOverMonthChange,
      };
    },
    enabled: !!user,
  });
}
