import { useEffect, useState } from "react";
import { useWeeklySummary } from "@/hooks/useWeeklySummary";
import { useUserSettings } from "@/hooks/useUserSettings";
import { toast } from "sonner";
import { Target, Sparkles, TrendingUp } from "lucide-react";

export function WeeklySummaryNotificationProvider({ children }: { children: React.ReactNode }) {
  const { data: summary } = useWeeklySummary();
  const { data: settings } = useUserSettings();
  const [hasShown, setHasShown] = useState(false);

  useEffect(() => {
    // Only show once per session on Sundays
    const today = new Date();
    const isSunday = today.getDay() === 0;
    const hasShownThisWeek = localStorage.getItem("weekly_summary_shown");
    const currentWeek = `${today.getFullYear()}-${Math.ceil((today.getTime() - new Date(today.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))}`;

    if (
      isSunday &&
      summary &&
      settings?.weekly_summary_notification !== false &&
      settings?.notifications_enabled !== false &&
      !hasShown &&
      hasShownThisWeek !== currentWeek
    ) {
      const { completionRate, goalsCompleted, suggestionsCompleted } = summary;
      const totalCompleted = goalsCompleted + suggestionsCompleted;

      if (totalCompleted > 0 || summary.totalGoals > 0 || summary.totalSuggestions > 0) {
        setTimeout(() => {
          toast(
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <div className="font-medium">Weekly Summary</div>
                <div className="text-sm text-muted-foreground">
                  {completionRate >= 75
                    ? `🌟 Amazing! ${completionRate}% completion rate this week!`
                    : completionRate >= 50
                    ? `💪 Great progress! ${completionRate}% completion rate.`
                    : `📊 ${totalCompleted} activities completed this week.`}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {goalsCompleted} goals • {suggestionsCompleted} suggestions
                </div>
              </div>
            </div>,
            {
              duration: 8000,
            }
          );
          setHasShown(true);
          localStorage.setItem("weekly_summary_shown", currentWeek);
        }, 3000);
      }
    }
  }, [summary, settings, hasShown]);

  return <>{children}</>;
}
