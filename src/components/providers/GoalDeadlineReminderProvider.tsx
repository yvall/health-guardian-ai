import { useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useUserSettings } from "@/hooks/useUserSettings";
import { useActiveGoals } from "@/hooks/useWellnessGamification";
import { differenceInHours } from "date-fns";

const GOAL_REMINDER_CHECK_KEY = "goal_deadline_reminder_check";
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // Check every 6 hours

export function GoalDeadlineReminderProvider() {
  const { user } = useAuth();
  const { data: settings } = useUserSettings();
  const { data: activeGoals = [] } = useActiveGoals();
  const hasCheckedRef = useRef(false);

  const checkAndNotify = useCallback(() => {
    // Don't run if already checked in this session
    if (hasCheckedRef.current) return;
    
    // Check if notifications are supported and enabled
    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;
    if (!settings?.notifications_enabled || !settings?.goal_deadline_reminders) return;
    
    // Check last reminder time
    const lastCheck = localStorage.getItem(GOAL_REMINDER_CHECK_KEY);
    const now = Date.now();
    
    if (lastCheck && now - parseInt(lastCheck) < CHECK_INTERVAL_MS) {
      hasCheckedRef.current = true;
      return;
    }

    // Find goals expiring within 24 hours
    const goalsExpiringSoon = activeGoals.filter(goal => {
      if (!goal.end_date) return false;
      const hoursRemaining = differenceInHours(new Date(goal.end_date), new Date());
      return hoursRemaining > 0 && hoursRemaining <= 24;
    });

    if (goalsExpiringSoon.length > 0) {
      // Show notification for each goal expiring soon
      goalsExpiringSoon.forEach(goal => {
        const hoursRemaining = differenceInHours(new Date(goal.end_date!), new Date());
        const timeText = hoursRemaining === 1 ? "1 hour" : `${hoursRemaining} hours`;
        
        new Notification("⏰ Goal Deadline Approaching!", {
          body: `"${goal.title}" expires in ${timeText}. Progress: ${goal.current_count}/${goal.target_count}`,
          icon: "/pwa-192x192.png",
          tag: `goal-deadline-${goal.id}`,
        });
      });
    }

    // Update last check time
    localStorage.setItem(GOAL_REMINDER_CHECK_KEY, now.toString());
    hasCheckedRef.current = true;
  }, [activeGoals, settings]);

  useEffect(() => {
    if (!user) return;
    
    // Initial check after a short delay
    const timeout = setTimeout(checkAndNotify, 3000);
    
    return () => clearTimeout(timeout);
  }, [user, checkAndNotify]);

  return null;
}