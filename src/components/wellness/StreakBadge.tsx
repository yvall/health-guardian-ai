import { Flame, Trophy } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useGoalStreak } from "@/hooks/useGoalStreak";

export function StreakBadge() {
  const { data, isLoading } = useGoalStreak();

  if (isLoading || !data) {
    return null;
  }

  const { currentStreak, longestStreak, isActiveToday } = data;

  if (currentStreak === 0 && longestStreak === 0) {
    return null;
  }

  return (
    <Card className={`overflow-hidden ${currentStreak > 0 ? "border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-orange-500/5" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-4">
          {/* Current Streak */}
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              currentStreak > 0 
                ? "bg-gradient-to-br from-amber-500 to-orange-500" 
                : "bg-muted"
            }`}>
              <Flame className={`w-6 h-6 ${currentStreak > 0 ? "text-white" : "text-muted-foreground"}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-foreground">{currentStreak}</span>
                <span className="text-sm text-muted-foreground">day streak</span>
              </div>
              {currentStreak > 0 && !isActiveToday && (
                <p className="text-xs text-amber-600">Complete an activity today to keep it!</p>
              )}
              {isActiveToday && currentStreak > 0 && (
                <p className="text-xs text-green-600">You're on fire today! 🔥</p>
              )}
              {currentStreak === 0 && (
                <p className="text-xs text-muted-foreground">Start a streak by completing activities</p>
              )}
            </div>
          </div>

          {/* Longest Streak */}
          {longestStreak > 0 && (
            <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
              <Trophy className="w-4 h-4 text-amber-500" />
              <div className="text-center">
                <div className="text-lg font-bold text-foreground">{longestStreak}</div>
                <div className="text-xs text-muted-foreground">Best</div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
