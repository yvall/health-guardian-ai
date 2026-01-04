import { useMemo } from "react";
import { TrendingUp, TrendingDown, Minus, Calendar, Target, CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useGoalHistory, useActiveGoals } from "@/hooks/useWellnessGamification";
import { useMoodEntries } from "@/hooks/useMoodEntries";
import { format, subDays, parseISO } from "date-fns";

const moodValues: Record<string, number> = {
  great: 5,
  good: 4,
  okay: 3,
  low: 2,
  sad: 1,
};

export function ThisWeekGoalsCard() {
  const { data: allGoals = [] } = useGoalHistory();
  const { data: activeGoals = [] } = useActiveGoals();
  const { data: moodEntries = [] } = useMoodEntries();
  
  const days = 7;
  const startDate = subDays(new Date(), days);
  
  const stats = useMemo(() => {
    // Filter goals completed this week
    const completedThisWeek = allGoals.filter(g => 
      g.is_completed && g.updated_at && new Date(g.updated_at) >= startDate
    ).length;
    
    // Goals created this week
    const createdThisWeek = allGoals.filter(g => 
      new Date(g.created_at) >= startDate
    ).length;
    
    // Active goals count
    const active = activeGoals.length;
    
    // Previous week for comparison
    const prevStartDate = subDays(startDate, days);
    const prevCompleted = allGoals.filter(g => 
      g.is_completed && g.updated_at && 
      new Date(g.updated_at) >= prevStartDate && 
      new Date(g.updated_at) < startDate
    ).length;
    
    const trend = completedThisWeek > prevCompleted ? "up" : 
                  completedThisWeek < prevCompleted ? "down" : "stable";
    
    return { completedThisWeek, createdThisWeek, active, trend, prevCompleted };
  }, [allGoals, activeGoals, startDate, days]);
  
  const moodStats = useMemo(() => {
    // Filter mood entries for this period
    const periodMoods = moodEntries.filter(m => 
      new Date(m.recorded_at) >= startDate
    );
    
    if (periodMoods.length === 0) return null;
    
    // Find mood associated with goal completion days
    const completionDates = allGoals
      .filter(g => g.is_completed && g.updated_at && new Date(g.updated_at) >= startDate)
      .map(g => new Date(g.updated_at!).toDateString());
    
    const moodsOnCompletionDays = periodMoods.filter(m => 
      completionDates.includes(new Date(m.recorded_at).toDateString())
    );
    
    const avgMoodOnCompletionDays = moodsOnCompletionDays.length > 0
      ? moodsOnCompletionDays.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / moodsOnCompletionDays.length
      : null;
    
    const avgMoodOverall = periodMoods.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / periodMoods.length;
    
    return { avgMoodOnCompletionDays, avgMoodOverall, hasData: moodsOnCompletionDays.length > 0 };
  }, [moodEntries, allGoals, startDate]);
  
  const TrendIcon = stats.trend === "up" ? TrendingUp : stats.trend === "down" ? TrendingDown : Minus;
  const trendColor = stats.trend === "up" ? "text-green-500" : stats.trend === "down" ? "text-red-500" : "text-muted-foreground";
  
  // Don't show if no goals activity
  if (stats.completedThisWeek === 0 && stats.active === 0 && stats.createdThisWeek === 0) {
    return null;
  }
  
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-medium">This Week Goals</span>
          </div>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
            {format(startDate, "MMM d")} - {format(new Date(), "MMM d")}
          </Badge>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-green-500" />
            <span className="text-lg font-bold">{stats.completedThisWeek}</span>
            <span className="text-xs text-muted-foreground">done</span>
            <TrendIcon className={`w-3 h-3 ${trendColor}`} />
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-1 text-sm">
            <Target className="w-3 h-3 text-primary" />
            <span className="font-medium">{stats.active} active</span>
          </div>
        </div>
        
        {moodStats && moodStats.hasData && moodStats.avgMoodOnCompletionDays !== null && (
          <p className="text-[11px] text-muted-foreground mt-2 bg-primary/5 rounded px-2 py-1">
            <span className="text-primary font-medium">Insight:</span>{" "}
            {moodStats.avgMoodOnCompletionDays > moodStats.avgMoodOverall 
              ? "Mood was higher on goal completion days"
              : moodStats.avgMoodOnCompletionDays === moodStats.avgMoodOverall
              ? "Mood stayed consistent on goal completion days"
              : "Keep going - completing goals builds momentum"}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
