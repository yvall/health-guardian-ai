import { useMemo } from "react";
import { Target, Sparkles, TrendingUp, CheckCircle, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useActiveGoals, useGoalHistory } from "@/hooks/useWellnessGamification";
import { useSuggestionHistory } from "@/hooks/useWellnessSuggestions";

export function ProgressDashboardWidget() {
  const { data: goals = [] } = useGoalHistory();
  const { data: activeGoals = [] } = useActiveGoals();
  const { data: suggestions = [] } = useSuggestionHistory();

  const goalStats = useMemo(() => {
    const completed = goals.filter(g => g.is_completed).length;
    const expired = goals.filter(g => !g.is_completed && g.end_date && new Date(g.end_date) < new Date()).length;
    const active = activeGoals.length;
    const total = goals.length;
    const successRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { completed, expired, active, total, successRate };
  }, [goals, activeGoals]);

  const suggestionStats = useMemo(() => {
    const completed = suggestions.filter(s => s.status === "completed").length;
    const active = suggestions.filter(s => s.status === "accepted" || s.status === "pending").length;
    const skipped = suggestions.filter(s => s.status === "declined").length;
    const total = suggestions.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { completed, active, skipped, total, completionRate };
  }, [suggestions]);

  // Don't show if no data
  if (goalStats.total === 0 && suggestionStats.total === 0) {
    return null;
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Progress Overview</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Goals Column */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 mb-2">
              <Target className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium">Goals</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Success Rate</span>
                <span className="font-medium text-primary">{goalStats.successRate}%</span>
              </div>
              <Progress value={goalStats.successRate} className="h-1.5" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="text-center bg-muted/30 rounded-md py-1.5">
                <div className="text-lg font-bold text-green-600">{goalStats.completed}</div>
                <div className="text-[10px] text-muted-foreground">Done</div>
              </div>
              <div className="text-center bg-muted/30 rounded-md py-1.5">
                <div className="text-lg font-bold text-foreground">{goalStats.active}</div>
                <div className="text-[10px] text-muted-foreground">Active</div>
              </div>
            </div>
          </div>

          {/* Suggestions Column */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              <span className="text-xs font-medium">Suggestions</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Completion Rate</span>
                <span className="font-medium text-purple-600">{suggestionStats.completionRate}%</span>
              </div>
              <Progress value={suggestionStats.completionRate} className="h-1.5" />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="text-center bg-muted/30 rounded-md py-1.5">
                <div className="text-lg font-bold text-green-600">{suggestionStats.completed}</div>
                <div className="text-[10px] text-muted-foreground">Done</div>
              </div>
              <div className="text-center bg-muted/30 rounded-md py-1.5">
                <div className="text-lg font-bold text-foreground">{suggestionStats.active}</div>
                <div className="text-[10px] text-muted-foreground">Active</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}