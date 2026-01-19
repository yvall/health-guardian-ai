import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Json } from "@/integrations/supabase/types";

export interface WellnessPlan {
  id: string;
  title: string;
  description: string | null;
  duration_days: number;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  image_url: string | null;
  is_official: boolean;
  created_at: string;
}

export interface PlanTask {
  type: string;
  duration?: number;
  label: string;
  prompt?: string;
}

export interface WellnessPlanDay {
  id: string;
  plan_id: string;
  day_number: number;
  title: string;
  description: string | null;
  tasks: PlanTask[];
  created_at: string;
}

export interface UserWellnessPlan {
  id: string;
  user_id: string;
  plan_id: string;
  started_at: string;
  current_day: number;
  completed_days: number[];
  is_active: boolean;
  completed_at: string | null;
}

export interface WellnessPlanProgress {
  id: string;
  user_plan_id: string;
  day_number: number;
  task_index: number;
  completed_at: string;
  notes: string | null;
}

// Fetch all available plans
export function useWellnessPlans() {
  return useQuery({
    queryKey: ["wellness_plans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wellness_plans")
        .select("*")
        .order("duration_days", { ascending: true });

      if (error) throw error;
      return data as WellnessPlan[];
    },
  });
}

// Fetch plan details with days
export function useWellnessPlanDetails(planId: string | null) {
  return useQuery({
    queryKey: ["wellness_plan_details", planId],
    queryFn: async () => {
      if (!planId) return null;

      const { data: plan, error: planError } = await supabase
        .from("wellness_plans")
        .select("*")
        .eq("id", planId)
        .single();

      if (planError) throw planError;

      const { data: days, error: daysError } = await supabase
        .from("wellness_plan_days")
        .select("*")
        .eq("plan_id", planId)
        .order("day_number", { ascending: true });

      if (daysError) throw daysError;

      // Parse JSONB tasks
      const parsedDays: WellnessPlanDay[] = days.map(day => ({
        ...day,
        tasks: (day.tasks as unknown as PlanTask[]) || [],
      }));

      return {
        plan: plan as WellnessPlan,
        days: parsedDays,
      };
    },
    enabled: !!planId,
  });
}

// Fetch user's active plans
export function useUserWellnessPlans() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["user_wellness_plans", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("user_wellness_plans")
        .select(`
          *,
          plan:wellness_plans(*)
        `)
        .eq("user_id", user.id)
        .order("started_at", { ascending: false });

      if (error) throw error;
      return data as (UserWellnessPlan & { plan: WellnessPlan })[];
    },
    enabled: !!user,
  });
}

// Get active plan
export function useActiveWellnessPlan() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["active_wellness_plan", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from("user_wellness_plans")
        .select(`
          *,
          plan:wellness_plans(*)
        `)
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      // Get today's tasks
      const { data: dayData, error: dayError } = await supabase
        .from("wellness_plan_days")
        .select("*")
        .eq("plan_id", data.plan_id)
        .eq("day_number", data.current_day)
        .single();

      if (dayError && dayError.code !== 'PGRST116') throw dayError;

      // Get progress for today
      const { data: progress, error: progressError } = await supabase
        .from("wellness_plan_progress")
        .select("*")
        .eq("user_plan_id", data.id)
        .eq("day_number", data.current_day);

      if (progressError) throw progressError;

      const parsedDay: WellnessPlanDay | null = dayData ? {
        ...dayData,
        tasks: (dayData.tasks as unknown as PlanTask[]) || [],
      } : null;

      return {
        userPlan: data as UserWellnessPlan & { plan: WellnessPlan },
        todayTasks: parsedDay,
        progress: progress as WellnessPlanProgress[],
      };
    },
    enabled: !!user,
  });
}

// Start a plan
export function useStartWellnessPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (planId: string) => {
      if (!user) throw new Error("Not authenticated");

      // Deactivate any existing active plans
      await supabase
        .from("user_wellness_plans")
        .update({ is_active: false })
        .eq("user_id", user.id)
        .eq("is_active", true);

      // Start new plan
      const { data, error } = await supabase
        .from("user_wellness_plans")
        .insert({
          user_id: user.id,
          plan_id: planId,
          current_day: 1,
          completed_days: [],
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_wellness_plans"] });
      queryClient.invalidateQueries({ queryKey: ["active_wellness_plan"] });
      toast.success("Plan started! Good luck on your journey!");
    },
    onError: () => {
      toast.error("Failed to start plan");
    },
  });
}

// Complete a task
export function useCompleteTask() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userPlanId,
      dayNumber,
      taskIndex,
      notes,
    }: {
      userPlanId: string;
      dayNumber: number;
      taskIndex: number;
      notes?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("wellness_plan_progress")
        .insert({
          user_plan_id: userPlanId,
          day_number: dayNumber,
          task_index: taskIndex,
          notes: notes || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["active_wellness_plan"] });
      toast.success("Task completed!");
    },
    onError: () => {
      toast.error("Failed to complete task");
    },
  });
}

// Complete a day and advance
export function useCompleteDayAndAdvance() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userPlanId,
      dayNumber,
      totalDays,
    }: {
      userPlanId: string;
      dayNumber: number;
      totalDays: number;
    }) => {
      if (!user) throw new Error("Not authenticated");

      // Get current completed days
      const { data: current, error: fetchError } = await supabase
        .from("user_wellness_plans")
        .select("completed_days")
        .eq("id", userPlanId)
        .single();

      if (fetchError) throw fetchError;

      const completedDays = [...(current.completed_days || []), dayNumber];
      const isLastDay = dayNumber >= totalDays;

      const { data, error } = await supabase
        .from("user_wellness_plans")
        .update({
          completed_days: completedDays,
          current_day: isLastDay ? dayNumber : dayNumber + 1,
          is_active: !isLastDay,
          completed_at: isLastDay ? new Date().toISOString() : null,
        })
        .eq("id", userPlanId)
        .select()
        .single();

      if (error) throw error;
      return { data, isComplete: isLastDay };
    },
    onSuccess: ({ isComplete }) => {
      queryClient.invalidateQueries({ queryKey: ["active_wellness_plan"] });
      queryClient.invalidateQueries({ queryKey: ["user_wellness_plans"] });
      if (isComplete) {
        toast.success("🎉 Congratulations! You completed the plan!");
      } else {
        toast.success("Day completed! See you tomorrow!");
      }
    },
    onError: () => {
      toast.error("Failed to advance day");
    },
  });
}

// Quit a plan
export function useQuitWellnessPlan() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userPlanId: string) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("user_wellness_plans")
        .update({ is_active: false })
        .eq("id", userPlanId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_wellness_plans"] });
      queryClient.invalidateQueries({ queryKey: ["active_wellness_plan"] });
      toast.success("Plan ended");
    },
    onError: () => {
      toast.error("Failed to quit plan");
    },
  });
}
