import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Wind, Timer, Anchor, User, ArrowRight, TrendingDown, TrendingUp, Minus, Moon, Zap, Heart, Eye } from "lucide-react";
import { useTodayMood, useMoodEntries } from "@/hooks/useMoodEntries";
import { useHdProfile } from "@/hooks/useHdProfile";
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

// HD-based exercise mappings (hidden from user, applied naturally)
const HD_TYPE_EXERCISE_PREFERENCES: Record<string, { primary: string[]; avoid: string[]; description: string }> = {
  Generator: {
    primary: ["meditation", "breathing"],
    avoid: [],
    description: "sustained focus exercises",
  },
  "Manifesting Generator": {
    primary: ["breathing", "grounding"],
    avoid: [],
    description: "quick varied exercises",
  },
  Projector: {
    primary: ["bodyscan", "meditation"],
    avoid: [],
    description: "rest and awareness exercises",
  },
  Manifestor: {
    primary: ["grounding", "breathing"],
    avoid: [],
    description: "centering exercises",
  },
  Reflector: {
    primary: ["meditation", "bodyscan"],
    avoid: [],
    description: "reflective practices",
  },
};

const HD_AUTHORITY_PREFERENCES: Record<string, { style: string; timing: string }> = {
  Emotional: { style: "gentle, extended", timing: "longer sessions recommended" },
  Sacral: { style: "responsive, energetic", timing: "when energy feels right" },
  Splenic: { style: "intuitive, immediate", timing: "short focused sessions" },
  Ego: { style: "willpower-based", timing: "committed regular practice" },
  "Self-Projected": { style: "verbal processing", timing: "guided practices" },
  Mental: { style: "analytical", timing: "structured sessions" },
  Lunar: { style: "cyclical", timing: "varying with natural rhythms" },
};

export function PersonalizedRecommendations() {
  const { data: todayMood, isLoading: loadingToday } = useTodayMood();
  const { data: moodEntries = [], isLoading: loadingEntries } = useMoodEntries();
  const { data: hdProfile, isLoading: loadingHd } = useHdProfile();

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

  // Get HD-aligned exercise preferences (silently applied)
  const hdPreferences = useMemo(() => {
    if (!hdProfile?.hd_type) return null;
    
    const typePrefs = HD_TYPE_EXERCISE_PREFERENCES[hdProfile.hd_type];
    const authorityPrefs = hdProfile.authority ? HD_AUTHORITY_PREFERENCES[hdProfile.authority] : null;
    
    return {
      primaryExercises: typePrefs?.primary || [],
      exerciseStyle: authorityPrefs?.style || "balanced",
      timing: authorityPrefs?.timing || "regular practice",
    };
  }, [hdProfile]);

  const recommendations = useMemo<Recommendation[]>(() => {
    if (!analysis) return getDefaultRecommendations(hdPreferences);

    const recs: Recommendation[] = [];
    const moodLevel = analysis.currentMood
      ? MOOD_VALUES[analysis.currentMood] || 3
      : analysis.avgMood;

    // HD-aware priority ordering
    const isProjectorOrReflector = hdProfile?.hd_type === "Projector" || hdProfile?.hd_type === "Reflector";
    const isGenerator = hdProfile?.hd_type === "Generator" || hdProfile?.hd_type === "Manifesting Generator";
    const isManifestor = hdProfile?.hd_type === "Manifestor";
    const hasEmotionalAuthority = hdProfile?.authority === "Emotional";

    // Low mood recommendations - prioritize based on HD
    if (moodLevel <= 2) {
      if (isProjectorOrReflector) {
        // Projectors/Reflectors: prioritize rest and gentle awareness
        recs.push({
          title: "Gentle Body Scan",
          description: "A calming practice to restore your energy through gentle awareness.",
          icon: <Eye className="w-5 h-5 text-blue-500" />,
          priority: "high",
          scrollTo: "bodyscan",
        });
        recs.push({
          title: "Deep Relaxation",
          description: "Let yourself fully rest - longer meditation to recharge.",
          icon: <Moon className="w-5 h-5 text-indigo-500" />,
          priority: "high",
          scrollTo: "meditation",
        });
      } else if (isGenerator) {
        // Generators: grounding and responsive exercises
        recs.push({
          title: "5-4-3-2-1 Grounding",
          description: "Reconnect with your body and natural energy.",
          icon: <Anchor className="w-5 h-5 text-teal-500" />,
          priority: "high",
          scrollTo: "grounding",
        });
        recs.push({
          title: "Energizing Breath",
          description: "Breathwork to help restore your natural vitality.",
          icon: <Zap className="w-5 h-5 text-amber-500" />,
          priority: "high",
          scrollTo: "breathing",
        });
      } else {
        // Default/Manifestor: centering exercises
        recs.push({
          title: "Centering Grounding",
          description: "Find your center and calm your mind.",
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
    }

    // Medium mood recommendations
    if (moodLevel > 2 && moodLevel < 4) {
      if (hasEmotionalAuthority) {
        // Emotional authority: longer, gentler practices
        recs.push({
          title: "Extended Meditation",
          description: "Give yourself time to process and find clarity.",
          icon: <Timer className="w-5 h-5 text-purple-500" />,
          priority: "medium",
          scrollTo: "meditation",
        });
      } else if (isProjectorOrReflector) {
        recs.push({
          title: "Awareness Meditation",
          description: "Gentle observation practice to restore balance.",
          icon: <Timer className="w-5 h-5 text-purple-500" />,
          priority: "medium",
          scrollTo: "meditation",
        });
      } else {
        recs.push({
          title: "Box Breathing",
          description: "Balance your nervous system with this simple technique.",
          icon: <Wind className="w-5 h-5 text-green-500" />,
          priority: "medium",
          scrollTo: "breathing",
        });
      }
      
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
      if (isProjectorOrReflector) {
        recs.push({
          title: "Deep Body Scan",
          description: "Enhance your natural sensitivity and awareness.",
          icon: <User className="w-5 h-5 text-blue-500" />,
          priority: "low",
          scrollTo: "bodyscan",
        });
      } else if (isGenerator) {
        recs.push({
          title: "Gratitude Meditation",
          description: "Channel your positive energy into deeper awareness.",
          icon: <Heart className="w-5 h-5 text-rose-500" />,
          priority: "low",
          scrollTo: "meditation",
        });
      } else {
        recs.push({
          title: "Body Scan",
          description: "Deepen your awareness while you're feeling good.",
          icon: <User className="w-5 h-5 text-blue-500" />,
          priority: "low",
          scrollTo: "bodyscan",
        });
      }
      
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
      const trendRec: Recommendation = isProjectorOrReflector
        ? {
            title: "Restorative Practice",
            description: "Your energy may need extra care. Take time to rest.",
            icon: <Moon className="w-5 h-5 text-indigo-500" />,
            priority: "high",
            scrollTo: "bodyscan",
          }
        : {
            title: "Stress Relief Session",
            description: "Your mood has been declining. Let's work on that together.",
            icon: <Sparkles className="w-5 h-5 text-amber-500" />,
            priority: "high",
            scrollTo: "grounding",
          };
      recs.unshift(trendRec);
    }

    return recs.slice(0, 3);
  }, [analysis, hdProfile, hdPreferences]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const isLoading = loadingToday || loadingEntries || loadingHd;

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

function getDefaultRecommendations(hdPreferences: { primaryExercises: string[]; exerciseStyle: string; timing: string } | null): Recommendation[] {
  // Apply HD preferences to defaults if available
  if (hdPreferences?.primaryExercises.includes("bodyscan")) {
    return [
      {
        title: "Body Scan Awareness",
        description: "Connect with your body through gentle observation.",
        icon: <Eye className="w-5 h-5 text-blue-500" />,
        priority: "medium",
        scrollTo: "bodyscan",
      },
      {
        title: "Gentle Meditation",
        description: "A peaceful meditation to start your practice.",
        icon: <Timer className="w-5 h-5 text-purple-500" />,
        priority: "medium",
        scrollTo: "meditation",
      },
      {
        title: "Calming Breath",
        description: "Simple breathing to find your center.",
        icon: <Wind className="w-5 h-5 text-green-500" />,
        priority: "low",
        scrollTo: "breathing",
      },
    ];
  }

  if (hdPreferences?.primaryExercises.includes("grounding")) {
    return [
      {
        title: "Quick Grounding",
        description: "The 5-4-3-2-1 technique helps bring you into the present moment.",
        icon: <Anchor className="w-5 h-5 text-teal-500" />,
        priority: "medium",
        scrollTo: "grounding",
      },
      {
        title: "Energizing Breath",
        description: "Breathwork to activate your natural energy.",
        icon: <Zap className="w-5 h-5 text-amber-500" />,
        priority: "medium",
        scrollTo: "breathing",
      },
      {
        title: "5-Minute Meditation",
        description: "A short meditation can make a big difference.",
        icon: <Timer className="w-5 h-5 text-purple-500" />,
        priority: "low",
        scrollTo: "meditation",
      },
    ];
  }

  // Standard defaults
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
