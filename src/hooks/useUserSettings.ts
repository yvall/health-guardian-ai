import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type UserSettings = {
  notifications_enabled: boolean;
  medication_reminders: boolean;
  appointment_reminders: boolean;
  mood_predictions_enabled: boolean;
  weekly_email_digest: boolean;
  goal_deadline_reminders: boolean;
  goal_streak_notifications: boolean;
  weekly_summary_notification: boolean;
};

const DEFAULT_SETTINGS: UserSettings = {
  notifications_enabled: true,
  medication_reminders: true,
  appointment_reminders: true,
  mood_predictions_enabled: true,
  weekly_email_digest: true,
  goal_deadline_reminders: true,
  goal_streak_notifications: true,
  weekly_summary_notification: true,
};

export function useUserSettings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["user_settings", user?.id],
    queryFn: async (): Promise<UserSettings> => {
      if (!user) return DEFAULT_SETTINGS;

      const { data, error } = await supabase
        .from("user_settings")
        .select("notifications_enabled, medication_reminders, appointment_reminders, mood_predictions_enabled, weekly_email_digest, goal_deadline_reminders, goal_streak_notifications, weekly_summary_notification")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      return {
        notifications_enabled: data?.notifications_enabled ?? DEFAULT_SETTINGS.notifications_enabled,
        medication_reminders: data?.medication_reminders ?? DEFAULT_SETTINGS.medication_reminders,
        appointment_reminders: data?.appointment_reminders ?? DEFAULT_SETTINGS.appointment_reminders,
        mood_predictions_enabled: data?.mood_predictions_enabled ?? DEFAULT_SETTINGS.mood_predictions_enabled,
        weekly_email_digest: data?.weekly_email_digest ?? DEFAULT_SETTINGS.weekly_email_digest,
        goal_deadline_reminders: data?.goal_deadline_reminders ?? DEFAULT_SETTINGS.goal_deadline_reminders,
        goal_streak_notifications: data?.goal_streak_notifications ?? DEFAULT_SETTINGS.goal_streak_notifications,
        weekly_summary_notification: data?.weekly_summary_notification ?? DEFAULT_SETTINGS.weekly_summary_notification,
      };
    },
    enabled: !!user,
    initialData: DEFAULT_SETTINGS,
  });
}

export function useUpdateUserSettings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (patch: Partial<UserSettings>) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("user_settings")
        .upsert(
          {
            user_id: user.id,
            ...patch,
          },
          { onConflict: "user_id" }
        );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_settings"] });
    },
  });
}
