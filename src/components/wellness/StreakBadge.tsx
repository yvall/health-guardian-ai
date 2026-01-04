import { Flame, Target, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useGoalStreak } from "@/hooks/useGoalStreak";
import { useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { useMemo } from "react";
import { startOfDay, subDays, isSameDay } from "date-fns";

interface StreakBadgeProps {
  compact?: boolean;
}

export function StreakBadge({ compact = false }: StreakBadgeProps) {
  const { data: goalData, isLoading: goalLoading } = useGoalStreak();
  const { data: suggestions = [], isLoading: suggestionsLoading } = useSuggestionHistory();

  // Calculate suggestion streak
  const suggestionStreak = useMemo(() => {
    const completedSuggestions = suggestions
      .filter(s => s.status === "completed" && s.completed_at)
      .sort((a, b) => new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime());

    if (completedSuggestions.length === 0) {
      return { current: 0, best: 0 };
    }

    const completionDates = [...new Set(
      completedSuggestions.map(s => startOfDay(new Date(s.completed_at!)).getTime())
    )].map(ts => new Date(ts)).sort((a, b) => b.getTime() - a.getTime());

    let currentStreak = 0;
    const today = startOfDay(new Date());
    const yesterday = startOfDay(subDays(new Date(), 1));

    if (completionDates.length > 0) {
      const mostRecent = completionDates[0];
      if (isSameDay(mostRecent, today) || isSameDay(mostRecent, yesterday)) {
        currentStreak = 1;
        for (let i = 1; i < completionDates.length; i++) {
          const diff = Math.round((completionDates[i - 1].getTime() - completionDates[i].getTime()) / (1000 * 60 * 60 * 24));
          if (diff === 1) {
            currentStreak++;
          } else {
            break;
          }
        }
      }
    }

    let longestStreak = 0;
    let tempStreak = 1;
    for (let i = 1; i < completionDates.length; i++) {
      const diff = Math.round((completionDates[i - 1].getTime() - completionDates[i].getTime()) / (1000 * 60 * 60 * 24));
      if (diff === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak, currentStreak);

    return { current: currentStreak, best: longestStreak };
  }, [suggestions]);

  const isLoading = goalLoading || suggestionsLoading;

  if (isLoading || !goalData) {
    return null;
  }

  const { currentStreak: goalCurrent, longestStreak: goalBest } = goalData;
  const hasAnyData = goalCurrent > 0 || goalBest > 0 || suggestionStreak.current > 0 || suggestionStreak.best > 0;

  if (!hasAnyData) {
    return null;
  }

  const totalCurrent = goalCurrent + suggestionStreak.current;
  const isOnFire = totalCurrent >= 2;

  if (compact) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="p-3">
          <div className="flex items-center gap-2 mb-2">
            <Flame className={`w-4 h-4 ${isOnFire ? "text-orange-500" : "text-muted-foreground"}`} />
            <span className="text-xs font-medium">Activity Streaks</span>
            {isOnFire && <span className="text-xs">🔥</span>}
          </div>
          <div className="flex gap-3">
            <div className="flex items-center gap-1.5">
              <Target className="w-3 h-3 text-primary" />
              <span className="text-sm font-bold">{goalCurrent}d</span>
              <span className="text-[10px] text-muted-foreground">(best: {goalBest})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-purple-500" />
              <span className="text-sm font-bold">{suggestionStreak.current}d</span>
              <span className="text-[10px] text-muted-foreground">(best: {suggestionStreak.best})</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`overflow-hidden ${isOnFire ? "border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-orange-500/5" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Flame className={`w-5 h-5 ${isOnFire ? "text-orange-500" : "text-muted-foreground"}`} />
          <span className="font-medium text-foreground">Activity Streaks</span>
          {isOnFire && <span className="text-xs">🔥</span>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Goals Streak */}
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Target className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">Goals</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{goalCurrent}</span>
              <span className="text-xs text-muted-foreground">days</span>
            </div>
            <div className="text-[10px] text-muted-foreground mt-1">
              Best: {goalBest} days
            </div>
          </div>

          {/* Suggestions Streak */}
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="flex items-center gap-1.5 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              <span className="text-xs font-medium text-muted-foreground">Suggestions</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground">{suggestionStreak.current}</span>
              <span className="text-xs text-muted-foreground">days</span>
            </div>
            <div className="text-[10px] text-muted-foreground mt-1">
              Best: {suggestionStreak.best} days
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
