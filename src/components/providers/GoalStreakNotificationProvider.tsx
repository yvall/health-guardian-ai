import { useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useUserSettings } from "@/hooks/useUserSettings";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useGoalHistory } from "@/hooks/useWellnessGamification";

export function GoalStreakNotificationProvider() {
  const { user } = useAuth();
  const { data: settings } = useUserSettings();
  const { sendNotification, isGranted } = usePushNotifications();
  const { data: goals = [] } = useGoalHistory();
  const lastNotifiedStreakRef = useRef<number>(0);

  useEffect(() => {
    if (!user || !settings?.goal_streak_notifications || !isGranted) return;

    // Calculate streak from completed goals using updated_at as completion date
    const completedGoals = goals
      .filter(g => g.is_completed)
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());

    if (completedGoals.length === 0) return;

    // Count consecutive days with goal completions
    const completionDates = new Set<string>();
    completedGoals.forEach(g => {
      const date = new Date(g.updated_at);
      date.setHours(0, 0, 0, 0);
      completionDates.add(date.toISOString().split('T')[0]);
    });

    // Check for consecutive days starting from today or yesterday
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Start counting from today if there's a completion, otherwise from yesterday
    let checkDate = completionDates.has(todayStr) ? today : 
                    completionDates.has(yesterdayStr) ? yesterday : null;

    let streak = 0;
    if (checkDate) {
      while (true) {
        const dateStr = checkDate.toISOString().split('T')[0];
        if (completionDates.has(dateStr)) {
          streak++;
          checkDate = new Date(checkDate);
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    // Notify for streaks of 3 or more days (and only once per streak level)
    if (streak >= 3 && streak > lastNotifiedStreakRef.current) {
      lastNotifiedStreakRef.current = streak;
      
      sendNotification(`🔥 ${streak} Day Goal Streak!`, {
        body: `Amazing! You've completed goals ${streak} days in a row. Keep it up!`,
        tag: `goal-streak-${streak}`,
      });
    }
  }, [user, settings?.goal_streak_notifications, isGranted, goals, sendNotification]);

  return null;
}
