import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { subDays, format, parseISO, startOfDay, isSameDay } from "date-fns";

type MoodValue = 1 | 2 | 3 | 4 | 5;

const moodToValue: Record<string, MoodValue> = {
  great: 5,
  good: 4,
  okay: 3,
  low: 2,
  sad: 1,
};

export type CorrelationDataPoint = {
  date: string;
  moodValue: number | null;
  moodLabel: string | null;
  goalsCompleted: number;
  suggestionsCompleted: number;
  totalActivities: number;
};

export type CorrelationStats = {
  correlation: number; // -1 to 1
  averageMoodWithActivities: number;
  averageMoodWithoutActivities: number;
  moodImprovement: number; // percentage improvement
  dataPoints: CorrelationDataPoint[];
  hasEnoughData: boolean;
};

export function useMoodCorrelation(days: number = 30) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["mood_correlation", user?.id, days],
    queryFn: async (): Promise<CorrelationStats> => {
      if (!user) throw new Error("Not authenticated");

      const startDate = subDays(new Date(), days);

      // Fetch mood entries for the period
      const { data: moodEntries, error: moodError } = await supabase
        .from("mood_entries")
        .select("mood, recorded_at")
        .eq("user_id", user.id)
        .gte("recorded_at", startDate.toISOString())
        .order("recorded_at", { ascending: true });

      if (moodError) throw moodError;

      // Fetch completed goals for the period
      const { data: goals, error: goalsError } = await supabase
        .from("wellness_goals")
        .select("is_completed, updated_at")
        .eq("user_id", user.id)
        .eq("is_completed", true)
        .gte("updated_at", startDate.toISOString());

      if (goalsError) throw goalsError;

      // Fetch completed suggestions for the period
      const { data: suggestions, error: suggestionsError } = await supabase
        .from("wellness_suggestions")
        .select("status, completed_at")
        .eq("user_id", user.id)
        .eq("status", "completed")
        .gte("completed_at", startDate.toISOString());

      if (suggestionsError) throw suggestionsError;

      // Group by day
      const dataPointsMap = new Map<string, CorrelationDataPoint>();

      // Initialize all days
      for (let i = 0; i <= days; i++) {
        const date = format(subDays(new Date(), days - i), "yyyy-MM-dd");
        dataPointsMap.set(date, {
          date,
          moodValue: null,
          moodLabel: null,
          goalsCompleted: 0,
          suggestionsCompleted: 0,
          totalActivities: 0,
        });
      }

      // Fill in mood entries (use the latest mood for each day)
      moodEntries?.forEach((entry) => {
        const date = format(parseISO(entry.recorded_at), "yyyy-MM-dd");
        const existing = dataPointsMap.get(date);
        if (existing) {
          existing.moodValue = moodToValue[entry.mood] || null;
          existing.moodLabel = entry.mood;
        }
      });

      // Fill in goals
      goals?.forEach((goal) => {
        if (goal.updated_at) {
          const date = format(parseISO(goal.updated_at), "yyyy-MM-dd");
          const existing = dataPointsMap.get(date);
          if (existing) {
            existing.goalsCompleted++;
            existing.totalActivities++;
          }
        }
      });

      // Fill in suggestions
      suggestions?.forEach((suggestion) => {
        if (suggestion.completed_at) {
          const date = format(parseISO(suggestion.completed_at), "yyyy-MM-dd");
          const existing = dataPointsMap.get(date);
          if (existing) {
            existing.suggestionsCompleted++;
            existing.totalActivities++;
          }
        }
      });

      const dataPoints = Array.from(dataPointsMap.values());

      // Calculate correlation and stats
      const daysWithMood = dataPoints.filter((d) => d.moodValue !== null);
      const daysWithActivities = daysWithMood.filter((d) => d.totalActivities > 0);
      const daysWithoutActivities = daysWithMood.filter((d) => d.totalActivities === 0);

      const avgMoodWithActivities =
        daysWithActivities.length > 0
          ? daysWithActivities.reduce((sum, d) => sum + (d.moodValue || 0), 0) / daysWithActivities.length
          : 0;

      const avgMoodWithoutActivities =
        daysWithoutActivities.length > 0
          ? daysWithoutActivities.reduce((sum, d) => sum + (d.moodValue || 0), 0) / daysWithoutActivities.length
          : 0;

      const moodImprovement =
        avgMoodWithoutActivities > 0
          ? ((avgMoodWithActivities - avgMoodWithoutActivities) / avgMoodWithoutActivities) * 100
          : 0;

      // Calculate Pearson correlation coefficient
      let correlation = 0;
      if (daysWithMood.length >= 5) {
        const moods = daysWithMood.map((d) => d.moodValue || 0);
        const activities = daysWithMood.map((d) => d.totalActivities);
        correlation = calculatePearsonCorrelation(moods, activities);
      }

      return {
        correlation,
        averageMoodWithActivities: Math.round(avgMoodWithActivities * 10) / 10,
        averageMoodWithoutActivities: Math.round(avgMoodWithoutActivities * 10) / 10,
        moodImprovement: Math.round(moodImprovement),
        dataPoints,
        hasEnoughData: daysWithMood.length >= 5,
      };
    },
    enabled: !!user,
  });
}

function calculatePearsonCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
  const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
  const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

  if (denominator === 0) return 0;
  return numerator / denominator;
}
