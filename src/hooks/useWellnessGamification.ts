import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type WellnessGoal = {
  id: string;
  user_id: string;
  title: string;
  category: string;
  target_count: number;
  current_count: number;
  period: string;
  start_date: string;
  end_date: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
};

export type GamificationStats = {
  points: number;
  level: number;
  pointsToNextLevel: number;
  levelProgress: number;
};

// Points system
const POINTS_CONFIG = {
  COMPLETE_SUGGESTION: 10,
  HIGH_RATING: 5, // bonus for 4+ star rating
  STREAK_DAY: 5, // per streak day
  GOAL_COMPLETE: 25,
};

const LEVEL_THRESHOLDS = [0, 50, 150, 300, 500, 750, 1000, 1500, 2000, 3000];

export function useGamificationStats() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["gamification_stats", user?.id],
    queryFn: async (): Promise<GamificationStats> => {
      if (!user) return { points: 0, level: 1, pointsToNextLevel: 50, levelProgress: 0 };

      const { data, error } = await supabase
        .from("user_settings")
        .select("wellness_points, wellness_level")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      const points = data?.wellness_points ?? 0;
      const level = data?.wellness_level ?? 1;
      
      const currentLevelThreshold = LEVEL_THRESHOLDS[level - 1] || 0;
      const nextLevelThreshold = LEVEL_THRESHOLDS[level] || LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1];
      const pointsToNextLevel = nextLevelThreshold - points;
      const levelProgress = ((points - currentLevelThreshold) / (nextLevelThreshold - currentLevelThreshold)) * 100;

      return { points, level, pointsToNextLevel: Math.max(0, pointsToNextLevel), levelProgress: Math.min(100, Math.max(0, levelProgress)) };
    },
    enabled: !!user,
  });
}

export function useAddPoints() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (pointsToAdd: number) => {
      if (!user) throw new Error("Not authenticated");

      // Get current stats
      const { data: current } = await supabase
        .from("user_settings")
        .select("wellness_points, wellness_level")
        .eq("user_id", user.id)
        .maybeSingle();

      const currentPoints = current?.wellness_points ?? 0;
      const currentLevel = current?.wellness_level ?? 1;
      const newPoints = currentPoints + pointsToAdd;

      // Calculate new level
      let newLevel = currentLevel;
      for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
        if (newPoints >= LEVEL_THRESHOLDS[i]) {
          newLevel = i + 1;
          break;
        }
      }

      const { error } = await supabase
        .from("user_settings")
        .upsert({
          user_id: user.id,
          wellness_points: newPoints,
          wellness_level: newLevel,
        }, { onConflict: "user_id" });

      if (error) throw error;

      return { newPoints, newLevel, leveledUp: newLevel > currentLevel };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["gamification_stats"] });
      return result;
    },
  });
}

export function useWellnessGoals() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["wellness_goals", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("wellness_goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as WellnessGoal[];
    },
    enabled: !!user,
  });
}

export function useActiveGoals() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["active_wellness_goals", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const now = new Date().toISOString();
      
      // Active goals: not completed AND not expired
      const { data, error } = await supabase
        .from("wellness_goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_completed", false)
        .or(`end_date.is.null,end_date.gt.${now}`)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as WellnessGoal[];
    },
    enabled: !!user,
  });
}

export function useExpiredGoals() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["expired_wellness_goals", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const now = new Date().toISOString();
      
      // Expired goals: not completed AND past end date
      const { data, error } = await supabase
        .from("wellness_goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_completed", false)
        .lt("end_date", now)
        .order("end_date", { ascending: false });

      if (error) throw error;
      return data as WellnessGoal[];
    },
    enabled: !!user,
  });
}

export function useGoalHistory() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["goal_history", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("wellness_goals")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as WellnessGoal[];
    },
    enabled: !!user,
  });
}

export function useCreateGoal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (goal: { title: string; category: string; target_count: number; period: string }) => {
      if (!user) throw new Error("Not authenticated");

      const now = new Date();
      let endDate = new Date();
      
      if (goal.period === "weekly") {
        endDate.setDate(now.getDate() + 7);
      } else if (goal.period === "monthly") {
        endDate.setMonth(now.getMonth() + 1);
      }

      const { data, error } = await supabase
        .from("wellness_goals")
        .insert({
          user_id: user.id,
          title: goal.title,
          category: goal.category,
          target_count: goal.target_count,
          period: goal.period,
          end_date: endDate.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["active_wellness_goals"] });
    },
  });
}

export function useUpdateGoalProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const addPoints = useAddPoints();

  return useMutation({
    mutationFn: async ({ goalId, increment = 1 }: { goalId: string; increment?: number }) => {
      if (!user) throw new Error("Not authenticated");

      // Get current goal
      const { data: goal, error: fetchError } = await supabase
        .from("wellness_goals")
        .select("*")
        .eq("id", goalId)
        .single();

      if (fetchError) throw fetchError;

      const newCount = Math.min((goal.current_count || 0) + increment, goal.target_count);
      const isCompleted = newCount >= goal.target_count;

      const { error } = await supabase
        .from("wellness_goals")
        .update({
          current_count: newCount,
          is_completed: isCompleted,
        })
        .eq("id", goalId);

      if (error) throw error;

      // Add bonus points for goal completion
      if (isCompleted && !goal.is_completed) {
        await addPoints.mutateAsync(POINTS_CONFIG.GOAL_COMPLETE);
      }

      return { newCount, isCompleted, goalTitle: goal.title };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["active_wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["expired_wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["goal_history"] });
    },
  });
}

export function useDeleteGoal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (goalId: string) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("wellness_goals")
        .delete()
        .eq("id", goalId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["active_wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["expired_wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["goal_history"] });
    },
  });
}

export function useResetGoal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (goalId: string) => {
      if (!user) throw new Error("Not authenticated");

      // Get current goal to preserve title, category, target, period
      const { data: goal, error: fetchError } = await supabase
        .from("wellness_goals")
        .select("*")
        .eq("id", goalId)
        .single();

      if (fetchError) throw fetchError;

      // Calculate new end date based on period
      const now = new Date();
      let endDate = new Date();
      
      if (goal.period === "weekly") {
        endDate.setDate(now.getDate() + 7);
      } else if (goal.period === "monthly") {
        endDate.setMonth(now.getMonth() + 1);
      }

      // Reset the goal
      const { error } = await supabase
        .from("wellness_goals")
        .update({
          current_count: 0,
          is_completed: false,
          start_date: now.toISOString(),
          end_date: endDate.toISOString(),
        })
        .eq("id", goalId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["active_wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["expired_wellness_goals"] });
      queryClient.invalidateQueries({ queryKey: ["goal_history"] });
    },
  });
}

export { POINTS_CONFIG };
