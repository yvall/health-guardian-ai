import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Wind, Timer, Anchor, User, ArrowRight, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { useTodayMood, useMoodEntries } from "@/hooks/useMoodEntries";
import { Skeleton } from "@/components/ui/skeleton";

interface Recommendation {
  title: string;
  description: string;
  icon: React.ReactNode;
  priority: "high" | "medium" | "low";
  scrollTo: string;
}

const MOOD_VALUES: Record<string, number> = {
  great: 5,
  good: 4,
  okay: 3,
  bad: 2,
  terrible: 1,
};

export function PersonalizedRecommendations() {
  const { data: todayMood, isLoading: loadingToday } = useTodayMood();
  const { data: moodEntries = [], isLoading: loadingEntries } = useMoodEntries();

  const analysis = useMemo(() => {
    if (!moodEntries.length) return null;

    // Get recent entries (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentEntries = moodEntries.filter(
      (e) => new Date(e.recorded_at) >= weekAgo
    );

    if (!recentEntries.length) return null;

    const avgMood =
      recentEntries.reduce((sum, e) => sum + (MOOD_VALUES[e.mood] || 3), 0) /
      recentEntries.length;

    // Calculate trend
    const firstHalf = recentEntries.slice(Math.floor(recentEntries.length / 2));
    const secondHalf = recentEntries.slice(0, Math.floor(recentEntries.length / 2));
    const firstAvg = firstHalf.reduce((s, e) => s + (MOOD_VALUES[e.mood] || 3), 0) / (firstHalf.length || 1);
    const secondAvg = secondHalf.reduce((s, e) => s + (MOOD_VALUES[e.mood] || 3), 0) / (secondHalf.length || 1);
    const trend = secondAvg - firstAvg;

    return {
      currentMood: todayMood?.mood || null,
      avgMood,
      trend,
      entryCount: recentEntries.length,
    };
  }, [moodEntries, todayMood]);

  const recommendations = useMemo<Recommendation[]>(() => {
    if (!analysis) return getDefaultRecommendations();

    const recs: Recommendation[] = [];
    const moodLevel = analysis.currentMood
      ? MOOD_VALUES[analysis.currentMood] || 3
      : analysis.avgMood;

    // Low mood recommendations
    if (moodLevel <= 2) {
      recs.push({
        title: "5-4-3-2-1 Grounding",
        description: "This technique can help when you're feeling overwhelmed or anxious.",
        icon: <Anchor className="w-5 h-5 text-teal-500" />,
        priority: "high",
        scrollTo: "grounding",
      });
      recs.push({
        title: "Calming Breath",
        description: "4-7-8 breathing activates your relaxation response.",
        icon: <Wind className="w-5 h-5 text-green-500" />,
        priority: "high",
        scrollTo: "breathing",
      });
    }

    // Medium mood recommendations
    if (moodLevel > 2 && moodLevel < 4) {
      recs.push({
        title: "Box Breathing",
        description: "Balance your nervous system with this simple technique.",
        icon: <Wind className="w-5 h-5 text-green-500" />,
        priority: "medium",
        scrollTo: "breathing",
      });
      recs.push({
        title: "Short Meditation",
        description: "A 5-minute session can help reset your mind.",
        icon: <Timer className="w-5 h-5 text-purple-500" />,
        priority: "medium",
        scrollTo: "meditation",
      });
    }

    // Good mood recommendations
    if (moodLevel >= 4) {
      recs.push({
        title: "Body Scan",
        description: "Deepen your awareness while you're feeling good.",
        icon: <User className="w-5 h-5 text-blue-500" />,
        priority: "low",
        scrollTo: "bodyscan",
      });
      recs.push({
        title: "Longer Meditation",
        description: "Try a 15-20 minute session to enhance your positive state.",
        icon: <Timer className="w-5 h-5 text-purple-500" />,
        priority: "low",
        scrollTo: "meditation",
      });
    }

    // Trend-based recommendations
    if (analysis.trend < -0.5) {
      recs.unshift({
        title: "Stress Relief Session",
        description: "Your mood has been declining. Let's work on that together.",
        icon: <Sparkles className="w-5 h-5 text-amber-500" />,
        priority: "high",
        scrollTo: "grounding",
      });
    }

    return recs.slice(0, 3);
  }, [analysis]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const isLoading = loadingToday || loadingEntries;

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="w-5 h-5 text-amber-500" />
            Personalized For You
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="w-5 h-5 text-amber-500" />
            Personalized For You
          </CardTitle>
          {analysis && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {analysis.trend > 0.3 ? (
                <>
                  <TrendingUp className="w-3 h-3 text-green-500" />
                  <span>Improving</span>
                </>
              ) : analysis.trend < -0.3 ? (
                <>
                  <TrendingDown className="w-3 h-3 text-amber-500" />
                  <span>Needs attention</span>
                </>
              ) : (
                <>
                  <Minus className="w-3 h-3" />
                  <span>Stable</span>
                </>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {!analysis && (
          <p className="text-sm text-muted-foreground mb-3">
            Track your mood to get personalized recommendations.
          </p>
        )}

        {recommendations.map((rec, i) => (
          <div
            key={i}
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
            onClick={() => scrollToSection(rec.scrollTo)}
          >
            <div className="flex-shrink-0">{rec.icon}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-medium text-sm">{rec.title}</p>
                {rec.priority === "high" && (
                  <Badge variant="secondary" className="text-xs">
                    Recommended
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1">
                {rec.description}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function getDefaultRecommendations(): Recommendation[] {
  return [
    {
      title: "Start with Breathing",
      description: "Box breathing is a great way to begin any mindfulness practice.",
      icon: <Wind className="w-5 h-5 text-green-500" />,
      priority: "medium",
      scrollTo: "breathing",
    },
    {
      title: "Quick Grounding",
      description: "The 5-4-3-2-1 technique helps bring you into the present moment.",
      icon: <Anchor className="w-5 h-5 text-teal-500" />,
      priority: "medium",
      scrollTo: "grounding",
    },
    {
      title: "5-Minute Meditation",
      description: "A short meditation can make a big difference in your day.",
      icon: <Timer className="w-5 h-5 text-purple-500" />,
      priority: "low",
      scrollTo: "meditation",
    },
  ];
}
