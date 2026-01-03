import { Zap, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useGamificationStats } from "@/hooks/useWellnessGamification";

const levelNames = [
  "Beginner", "Explorer", "Seeker", "Achiever", "Champion",
  "Master", "Expert", "Legend", "Wellness Guru", "Enlightened"
];

export function GamificationWidget() {
  const { data: stats, isLoading } = useGamificationStats();

  if (isLoading || !stats) return null;

  const levelName = levelNames[Math.min(stats.level - 1, levelNames.length - 1)];

  return (
    <Card className="bg-gradient-to-br from-primary/10 to-purple-500/10 border-primary/20">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-medium">Level {stats.level}</p>
              <p className="text-xs text-muted-foreground">{levelName}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-amber-500">
              <Star className="w-4 h-4 fill-amber-400" />
              <span className="font-bold">{stats.points}</span>
            </div>
            <p className="text-xs text-muted-foreground">points</p>
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Progress to Level {stats.level + 1}</span>
            <span>{Math.round(stats.levelProgress)}%</span>
          </div>
          <Progress value={stats.levelProgress} className="h-2" />
          {stats.pointsToNextLevel > 0 && (
            <p className="text-xs text-muted-foreground text-center mt-1">
              {stats.pointsToNextLevel} points to next level
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
