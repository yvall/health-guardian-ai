import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Flame, Trophy, Clock, Target, Award } from "lucide-react";
import { useMindfulnessStreak, useMindfulnessStats, MINDFULNESS_BADGES, BadgeKey } from "@/hooks/useMindfulnessSessions";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function MindfulnessStreakWidget() {
  const { data: streak, isLoading: streakLoading } = useMindfulnessStreak();
  const { data: stats, isLoading: statsLoading } = useMindfulnessStats();

  const isLoading = streakLoading || statsLoading;

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  const currentStreak = streak?.current_streak || 0;
  const longestStreak = streak?.longest_streak || 0;
  const totalSessions = stats?.totalSessions || 0;
  const totalMinutes = stats?.totalMinutes || 0;
  const thisWeek = stats?.thisWeek || 0;
  const earnedBadges = streak?.badges_earned || [];

  // Calculate progress to next streak badge
  const nextStreakGoal = currentStreak < 3 ? 3 : currentStreak < 7 ? 7 : currentStreak < 14 ? 14 : currentStreak < 30 ? 30 : 30;
  const streakProgress = Math.min((currentStreak / nextStreakGoal) * 100, 100);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Flame className="w-5 h-5 text-orange-500" />
          Mindfulness Streak
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Streak Display */}
        <div className="flex items-center justify-between">
          <div className="text-center">
            <div className="text-3xl font-bold text-orange-500">{currentStreak}</div>
            <div className="text-xs text-muted-foreground">Day Streak</div>
          </div>
          <div className="flex-1 mx-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Progress to {nextStreakGoal} days</span>
              <span>{currentStreak}/{nextStreakGoal}</span>
            </div>
            <Progress value={streakProgress} className="h-2" />
          </div>
          <div className="text-center">
            <div className="text-xl font-semibold text-muted-foreground">{longestStreak}</div>
            <div className="text-xs text-muted-foreground">Best</div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2 bg-muted/50 rounded-lg">
            <Target className="w-4 h-4 mx-auto text-primary mb-1" />
            <div className="text-lg font-semibold">{totalSessions}</div>
            <div className="text-xs text-muted-foreground">Sessions</div>
          </div>
          <div className="p-2 bg-muted/50 rounded-lg">
            <Clock className="w-4 h-4 mx-auto text-blue-500 mb-1" />
            <div className="text-lg font-semibold">{totalMinutes}</div>
            <div className="text-xs text-muted-foreground">Minutes</div>
          </div>
          <div className="p-2 bg-muted/50 rounded-lg">
            <Trophy className="w-4 h-4 mx-auto text-amber-500 mb-1" />
            <div className="text-lg font-semibold">{thisWeek}</div>
            <div className="text-xs text-muted-foreground">This Week</div>
          </div>
        </div>

        {/* Badges */}
        {earnedBadges.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Award className="w-4 h-4 text-purple-500" />
              Badges Earned ({earnedBadges.length})
            </div>
            <TooltipProvider>
              <div className="flex flex-wrap gap-2">
                {earnedBadges.map((badgeKey) => {
                  const badge = MINDFULNESS_BADGES[badgeKey as BadgeKey];
                  if (!badge) return null;
                  return (
                    <Tooltip key={badgeKey}>
                      <TooltipTrigger asChild>
                        <Badge variant="secondary" className="cursor-default text-lg px-2 py-1">
                          {badge.icon}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="font-medium">{badge.name}</p>
                        <p className="text-xs text-muted-foreground">{badge.description}</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </TooltipProvider>
          </div>
        )}

        {/* Upcoming badges hint */}
        {earnedBadges.length < Object.keys(MINDFULNESS_BADGES).length && (
          <div className="text-xs text-muted-foreground text-center">
            Keep practicing to unlock more badges! 🎯
          </div>
        )}
      </CardContent>
    </Card>
  );
}
