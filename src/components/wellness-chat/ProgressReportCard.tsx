import { useMemo } from "react";
import { TrendingUp, TrendingDown, Minus, Calendar, Star, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { useMoodEntries } from "@/hooks/useMoodEntries";
import { format, subDays, subWeeks, startOfWeek, endOfWeek, isWithinInterval } from "date-fns";

interface ProgressReportCardProps {
  period: "weekly" | "monthly";
}

const moodValues: Record<string, number> = {
  great: 5,
  good: 4,
  okay: 3,
  low: 2,
  sad: 1,
};

export function ProgressReportCard({ period }: ProgressReportCardProps) {
  const { data: allSuggestions = [] } = useSuggestionHistory();
  const { data: moodEntries = [] } = useMoodEntries();
  
  const periodLabel = period === "weekly" ? "This Week" : "This Month";
  const days = period === "weekly" ? 7 : 30;
  const startDate = subDays(new Date(), days);
  
  const stats = useMemo(() => {
    // Filter suggestions for this period
    const periodSuggestions = allSuggestions.filter(s => 
      new Date(s.created_at) >= startDate
    );
    
    const completed = periodSuggestions.filter(s => s.status === "completed").length;
    const accepted = periodSuggestions.filter(s => s.status === "accepted").length;
    const total = periodSuggestions.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    // Calculate average rating
    const ratingsSum = periodSuggestions
      .filter(s => s.rating)
      .reduce((acc, s) => acc + (s.rating || 0), 0);
    const ratingsCount = periodSuggestions.filter(s => s.rating).length;
    const avgRating = ratingsCount > 0 ? (ratingsSum / ratingsCount).toFixed(1) : null;
    
    // Previous period for comparison
    const prevStartDate = subDays(startDate, days);
    const prevPeriodSuggestions = allSuggestions.filter(s => 
      new Date(s.created_at) >= prevStartDate && new Date(s.created_at) < startDate
    );
    const prevCompleted = prevPeriodSuggestions.filter(s => s.status === "completed").length;
    const prevTotal = prevPeriodSuggestions.length;
    const prevCompletionRate = prevTotal > 0 ? Math.round((prevCompleted / prevTotal) * 100) : 0;
    
    const trend = completionRate > prevCompletionRate ? "up" : 
                  completionRate < prevCompletionRate ? "down" : "stable";
    
    return { completed, accepted, total, completionRate, avgRating, trend, prevCompletionRate };
  }, [allSuggestions, startDate, days]);
  
  const moodStats = useMemo(() => {
    // Filter mood entries for this period
    const periodMoods = moodEntries.filter(m => 
      new Date(m.recorded_at) >= startDate
    );
    
    if (periodMoods.length === 0) return null;
    
    const avgMood = periodMoods.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / periodMoods.length;
    
    // Previous period mood
    const prevStartDate = subDays(startDate, days);
    const prevPeriodMoods = moodEntries.filter(m => 
      new Date(m.recorded_at) >= prevStartDate && new Date(m.recorded_at) < startDate
    );
    
    let moodTrend: "up" | "down" | "stable" = "stable";
    if (prevPeriodMoods.length > 0) {
      const prevAvgMood = prevPeriodMoods.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / prevPeriodMoods.length;
      moodTrend = avgMood > prevAvgMood + 0.3 ? "up" : avgMood < prevAvgMood - 0.3 ? "down" : "stable";
    }
    
    // Find mood associated with completed suggestions
    const completedDates = allSuggestions
      .filter(s => s.completed_at && new Date(s.completed_at) >= startDate)
      .map(s => new Date(s.completed_at!).toDateString());
    
    const moodsOnCompletionDays = periodMoods.filter(m => 
      completedDates.includes(new Date(m.recorded_at).toDateString())
    );
    
    const avgMoodOnCompletionDays = moodsOnCompletionDays.length > 0
      ? moodsOnCompletionDays.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / moodsOnCompletionDays.length
      : null;
    
    return { avgMood, moodTrend, avgMoodOnCompletionDays, totalEntries: periodMoods.length };
  }, [moodEntries, allSuggestions, startDate, days]);
  
  const TrendIcon = stats.trend === "up" ? TrendingUp : stats.trend === "down" ? TrendingDown : Minus;
  const trendColor = stats.trend === "up" ? "text-green-500" : stats.trend === "down" ? "text-red-500" : "text-muted-foreground";
  
  if (stats.total === 0 && (!moodStats || moodStats.totalEntries === 0)) {
    return null;
  }
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            {periodLabel} Report
          </CardTitle>
          <Badge variant="secondary" className="text-xs">
            {format(startDate, "MMM d")} - {format(new Date(), "MMM d")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-muted/30 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1">
              <span className="text-2xl font-bold">{stats.completionRate}%</span>
              <TrendIcon className={`w-4 h-4 ${trendColor}`} />
            </div>
            <p className="text-xs text-muted-foreground">Completion Rate</p>
          </div>
          <div className="bg-muted/30 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1">
              <Target className="w-4 h-4 text-primary" />
              <span className="text-2xl font-bold">{stats.completed}</span>
              <span className="text-sm text-muted-foreground">/ {stats.total}</span>
            </div>
            <p className="text-xs text-muted-foreground">Completed</p>
          </div>
        </div>
        
        {stats.avgRating && (
          <div className="bg-amber-500/10 rounded-lg p-2 mb-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Average Rating</span>
            <div className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="text-sm font-medium">{stats.avgRating}</span>
            </div>
          </div>
        )}
        
        {moodStats && moodStats.avgMoodOnCompletionDays !== null && (
          <div className="bg-primary/5 rounded-lg p-2 text-xs text-muted-foreground">
            <span className="text-primary font-medium">Insight: </span>
            Your mood was {moodStats.avgMoodOnCompletionDays > 3.5 ? "higher" : "about average"} on days you completed suggestions.
            {stats.trend === "up" && " Keep up the great work!"}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
