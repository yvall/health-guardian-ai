import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { subDays } from "date-fns";

export type WeeklySummary = {
  goalsCompleted: number;
  suggestionsCompleted: number;
  totalGoals: number;
  totalSuggestions: number;
  completionRate: number;
};

export function useWeeklySummary() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["weekly_summary", user?.id],
    queryFn: async (): Promise<WeeklySummary> => {
      if (!user) throw new Error("Not authenticated");

      const oneWeekAgo = subDays(new Date(), 7);

      // Fetch goals from the past week
      const [
        completedGoalsResult,
        completedSuggestionsResult,
        totalGoalsResult,
        totalSuggestionsResult,
      ] = await Promise.all([
        supabase
          .from("wellness_goals")
          .select("id")
          .eq("user_id", user.id)
          .eq("is_completed", true)
          .gte("updated_at", oneWeekAgo.toISOString()),
        supabase
          .from("wellness_suggestions")
          .select("id")
          .eq("user_id", user.id)
          .eq("status", "completed")
          .gte("completed_at", oneWeekAgo.toISOString()),
        supabase
          .from("wellness_goals")
          .select("id")
          .eq("user_id", user.id)
          .gte("created_at", oneWeekAgo.toISOString()),
        supabase
          .from("wellness_suggestions")
          .select("id")
          .eq("user_id", user.id)
          .gte("created_at", oneWeekAgo.toISOString()),
      ]);

      const goalsCompleted = completedGoalsResult.data?.length || 0;
      const suggestionsCompleted = completedSuggestionsResult.data?.length || 0;
      const totalGoals = totalGoalsResult.data?.length || 0;
      const totalSuggestions = totalSuggestionsResult.data?.length || 0;

      const totalItems = totalGoals + totalSuggestions;
      const totalCompleted = goalsCompleted + suggestionsCompleted;
      const completionRate = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;

      return {
        goalsCompleted,
        suggestionsCompleted,
        totalGoals,
        totalSuggestions,
        completionRate,
      };
    },
    enabled: !!user,
  });
}
