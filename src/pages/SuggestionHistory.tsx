import { useState, useMemo, useRef } from "react";
import { Trophy, Star, ChevronDown, ChevronUp, CheckCircle, XCircle, Clock, Sparkles, Download, Share2, TrendingUp, TrendingDown, Minus, Calendar, Flame, BarChart3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSuggestionHistory, useCompleteSuggestion, useDeclineSuggestion, WellnessSuggestion } from "@/hooks/useWellnessSuggestions";
import { useMoodEntries } from "@/hooks/useMoodEntries";
import { SuggestionFeedbackDialog } from "@/components/wellness-chat/SuggestionFeedbackDialog";
import { format, subDays, subMonths, startOfMonth, endOfMonth, eachWeekOfInterval, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, startOfDay } from "date-fns";
import { toast } from "sonner";
import jsPDF from "jspdf";

const categoryColors: Record<string, { bg: string; text: string }> = {
  mindfulness: { bg: "bg-green-500/10", text: "text-green-600" },
  activity: { bg: "bg-blue-500/10", text: "text-blue-600" },
  social: { bg: "bg-pink-500/10", text: "text-pink-600" },
  rest: { bg: "bg-purple-500/10", text: "text-purple-600" },
  reflection: { bg: "bg-amber-500/10", text: "text-amber-600" },
  other: { bg: "bg-muted", text: "text-muted-foreground" },
};

const statusIcons = {
  pending: Clock,
  accepted: Clock,
  declined: XCircle,
  completed: CheckCircle,
};

const moodValues: Record<string, number> = {
  great: 5,
  good: 4,
  okay: 3,
  low: 2,
  sad: 1,
};

const SuggestionHistory = () => {
  const { t } = useTranslation();
  const { data: suggestions = [], isLoading } = useSuggestionHistory();
  const { data: moodEntries = [] } = useMoodEntries();
  const completeSuggestion = useCompleteSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  const [activeTab, setActiveTab] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<WellnessSuggestion | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  // Calculate stats
  const stats = useMemo(() => {
    const completed = suggestions.filter(s => s.status === "completed").length;
    const accepted = suggestions.filter(s => s.status === "accepted").length;
    const declined = suggestions.filter(s => s.status === "declined").length;
    const total = suggestions.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    const ratingsSum = suggestions
      .filter(s => s.rating)
      .reduce((acc, s) => acc + (s.rating || 0), 0);
    const ratingsCount = suggestions.filter(s => s.rating).length;
    const avgRating = ratingsCount > 0 ? (ratingsSum / ratingsCount).toFixed(1) : null;

    return { completed, accepted, declined, total, completionRate, avgRating };
  }, [suggestions]);

  // Monthly trends data
  const monthlyTrends = useMemo(() => {
    const startDate = subMonths(new Date(), 1);
    const weeks = eachWeekOfInterval({ start: startDate, end: new Date() });
    
    return weeks.map((weekStart, index) => {
      const weekEnd = endOfWeek(weekStart);
      const weekSuggestions = suggestions.filter(s => {
        const date = new Date(s.created_at);
        return date >= weekStart && date <= weekEnd;
      });
      
      const completed = weekSuggestions.filter(s => s.status === "completed").length;
      const total = weekSuggestions.length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
      
      // Mood for this week
      const weekMoods = moodEntries.filter(m => {
        const date = new Date(m.recorded_at);
        return date >= weekStart && date <= weekEnd;
      });
      const avgMood = weekMoods.length > 0
        ? weekMoods.reduce((acc, m) => acc + (moodValues[m.mood] || 3), 0) / weekMoods.length
        : null;
      
      return {
        week: `Week ${index + 1}`,
        label: format(weekStart, "MMM d"),
        completed,
        total,
        rate,
        avgMood,
      };
    });
  }, [suggestions, moodEntries]);

  // Filter suggestions based on active tab
  const filteredSuggestions = useMemo(() => {
    if (activeTab === "all") return suggestions;
    return suggestions.filter(s => s.status === activeTab);
  }, [suggestions, activeTab]);

  // Streak tracking - consecutive days with completed suggestions
  const streakData = useMemo(() => {
    const completedSuggestions = suggestions
      .filter(s => s.status === "completed" && s.completed_at)
      .sort((a, b) => new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime());
    
    if (completedSuggestions.length === 0) {
      return { currentStreak: 0, longestStreak: 0, streakDays: [] as Date[] };
    }
    
    // Get unique completion dates
    const completionDates = [...new Set(
      completedSuggestions.map(s => startOfDay(new Date(s.completed_at!)).getTime())
    )].map(ts => new Date(ts)).sort((a, b) => b.getTime() - a.getTime());
    
    // Calculate current streak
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
    
    // Calculate longest streak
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
    
    return { currentStreak, longestStreak, streakDays: completionDates.slice(0, 7) };
  }, [suggestions]);

  // Category analytics
  const categoryAnalytics = useMemo(() => {
    const categories = ["mindfulness", "activity", "social", "rest", "reflection"];
    
    return categories.map(category => {
      const categorySuggestions = suggestions.filter(s => s.category === category);
      const completed = categorySuggestions.filter(s => s.status === "completed").length;
      const total = categorySuggestions.length;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
      
      const ratings = categorySuggestions
        .filter(s => s.rating)
        .map(s => s.rating!);
      const avgRating = ratings.length > 0 
        ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
        : null;
      
      return { category, completed, total, rate, avgRating };
    }).filter(c => c.total > 0).sort((a, b) => b.rate - a.rate);
  }, [suggestions]);

  // Achievement badges based on completion + streaks
  const achievements = useMemo(() => {
    const badges = [];
    if (stats.completed >= 1) badges.push({ label: "First Step", icon: "🌱", desc: "Completed your first suggestion" });
    if (stats.completed >= 5) badges.push({ label: "Committed", icon: "💪", desc: "Completed 5 suggestions" });
    if (stats.completed >= 10) badges.push({ label: "Wellness Warrior", icon: "🏆", desc: "Completed 10 suggestions" });
    if (stats.completed >= 25) badges.push({ label: "Master", icon: "👑", desc: "Completed 25 suggestions" });
    if (stats.avgRating && parseFloat(stats.avgRating) >= 4) badges.push({ label: "High Standards", icon: "⭐", desc: "Average rating of 4+ stars" });
    // Streak badges
    if (streakData.currentStreak >= 3) badges.push({ label: "On Fire", icon: "🔥", desc: "3+ day streak" });
    if (streakData.currentStreak >= 7) badges.push({ label: "Week Warrior", icon: "💫", desc: "7+ day streak" });
    if (streakData.longestStreak >= 14) badges.push({ label: "Unstoppable", icon: "🚀", desc: "14+ day streak achieved" });
    return badges;
  }, [stats, streakData]);

  const renderStars = (rating: number | null) => {
    if (!rating) return null;
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3 h-3 ${
              star <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    );
  };

  const handleComplete = (suggestion: WellnessSuggestion) => {
    setSelectedSuggestion(suggestion);
    setFeedbackDialogOpen(true);
  };

  const handleFeedbackSubmit = async (rating: number, comment?: string) => {
    if (!selectedSuggestion) return;
    
    try {
      await completeSuggestion.mutateAsync({
        suggestionId: selectedSuggestion.id,
        rating,
        feedbackComment: comment,
      });
      toast.success("Great job completing this suggestion!");
      setFeedbackDialogOpen(false);
      setSelectedSuggestion(null);
    } catch (error) {
      toast.error("Failed to complete suggestion");
    }
  };

  const handleSkip = async (suggestionId: string) => {
    try {
      await declineSuggestion.mutateAsync({ suggestionId, reason: "Skipped" });
      toast.success("Suggestion skipped");
    } catch (error) {
      toast.error("Failed to skip suggestion");
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Title
    doc.setFontSize(20);
    doc.text("Wellness Progress Report", pageWidth / 2, 20, { align: "center" });
    
    doc.setFontSize(12);
    doc.text(format(new Date(), "MMMM d, yyyy"), pageWidth / 2, 28, { align: "center" });
    
    // Stats
    doc.setFontSize(14);
    doc.text("Summary", 20, 45);
    doc.setFontSize(11);
    doc.text(`Completed Suggestions: ${stats.completed}`, 20, 55);
    doc.text(`Completion Rate: ${stats.completionRate}%`, 20, 62);
    doc.text(`In Progress: ${stats.accepted}`, 20, 69);
    doc.text(`Average Rating: ${stats.avgRating || "N/A"}`, 20, 76);
    
    // Achievements
    if (achievements.length > 0) {
      doc.setFontSize(14);
      doc.text("Achievements", 20, 92);
      doc.setFontSize(11);
      achievements.forEach((badge, index) => {
        doc.text(`${badge.icon} ${badge.label} - ${badge.desc}`, 20, 102 + index * 7);
      });
    }
    
    // Monthly trends
    let yPos = achievements.length > 0 ? 102 + achievements.length * 7 + 15 : 92;
    doc.setFontSize(14);
    doc.text("Monthly Trends", 20, yPos);
    doc.setFontSize(11);
    yPos += 10;
    monthlyTrends.forEach((week) => {
      doc.text(`${week.label}: ${week.completed}/${week.total} completed (${week.rate}%)`, 20, yPos);
      yPos += 7;
    });
    
    doc.save("wellness-report.pdf");
    toast.success("Report downloaded!");
  };

  const shareProgress = async () => {
    const shareText = `My Wellness Progress: ${stats.completed} suggestions completed with ${stats.completionRate}% completion rate! ${achievements.map(a => a.icon).join(" ")}`;
    
    try {
      if (navigator.share) {
        await navigator.share({
          title: "My Wellness Progress",
          text: shareText,
        });
        toast.success("Shared successfully!");
      } else {
        await navigator.clipboard.writeText(shareText);
        toast.success("Progress copied to clipboard!");
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        // User cancelled - do nothing
        return;
      }
      // Try clipboard as fallback
      try {
        await navigator.clipboard.writeText(shareText);
        toast.success("Progress copied to clipboard!");
      } catch {
        toast.error("Unable to share. Please copy manually.");
      }
    }
  };

  const SuggestionItem = ({ suggestion }: { suggestion: WellnessSuggestion }) => {
    const StatusIcon = statusIcons[suggestion.status];
    const colors = categoryColors[suggestion.category] || categoryColors.other;
    const isExpanded = expandedId === suggestion.id;
    const isActive = suggestion.status === "accepted";

    return (
      <Card className="mb-3">
        <CardContent className="p-4">
          <div 
            className="flex items-start gap-3 cursor-pointer"
            onClick={() => setExpandedId(isExpanded ? null : suggestion.id)}
          >
            <div className={`w-8 h-8 rounded-lg ${colors.bg} flex items-center justify-center flex-shrink-0`}>
              <StatusIcon className={`w-4 h-4 ${
                suggestion.status === "completed" ? "text-green-600" :
                suggestion.status === "declined" ? "text-muted-foreground" :
                colors.text
              }`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm text-foreground ${isExpanded ? '' : 'line-clamp-2'}`}>
                {suggestion.suggestion_text}
              </p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge variant="secondary" className={`text-xs ${colors.bg} ${colors.text} border-0`}>
                  {suggestion.category}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(suggestion.created_at), "MMM d, yyyy")}
                </span>
                {suggestion.rating && renderStars(suggestion.rating)}
              </div>
            </div>
            <Button variant="ghost" size="icon" className="w-6 h-6 flex-shrink-0">
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          </div>
          
          {isExpanded && (
            <div className="mt-4 pt-4 border-t border-border/50 space-y-3">
              {suggestion.feedback_comment && (
                <p className="text-sm text-muted-foreground italic bg-muted/30 rounded-lg p-3">
                  "{suggestion.feedback_comment}"
                </p>
              )}
              {suggestion.decline_reason && (
                <p className="text-sm text-muted-foreground bg-muted/30 rounded-lg p-3">
                  <span className="font-medium">Reason:</span> {suggestion.decline_reason}
                </p>
              )}
              
              {/* Quick actions for active suggestions */}
              {isActive && (
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="default"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleComplete(suggestion);
                    }}
                    disabled={completeSuggestion.isPending}
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Mark Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSkip(suggestion.id);
                    }}
                    disabled={declineSuggestion.isPending}
                  >
                    <XCircle className="w-4 h-4 mr-1" />
                    Skip
                  </Button>
                </div>
              )}
              
              {/* Timestamps */}
              <div className="text-xs text-muted-foreground space-y-1">
                {suggestion.accepted_at && (
                  <p>Accepted: {format(new Date(suggestion.accepted_at), "MMM d, yyyy 'at' h:mm a")}</p>
                )}
                {suggestion.completed_at && (
                  <p>Completed: {format(new Date(suggestion.completed_at), "MMM d, yyyy 'at' h:mm a")}</p>
                )}
                {suggestion.declined_at && (
                  <p>Skipped: {format(new Date(suggestion.declined_at), "MMM d, yyyy 'at' h:mm a")}</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <AppLayout>
      <PageHeader title="My Progress" subtitle="Track your wellness journey" showBack />

      <div className="px-4 py-6 space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-green-600">{stats.completed}</div>
              <div className="text-xs text-muted-foreground">Completed</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-primary">{stats.completionRate}%</div>
              <div className="text-xs text-muted-foreground">Completion Rate</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-foreground">{stats.accepted}</div>
              <div className="text-xs text-muted-foreground">In Progress</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-foreground">{stats.avgRating || "-"}</div>
              <div className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                Avg Rating
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Achievements */}
        {achievements.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Achievements
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex gap-2 flex-wrap">
                {achievements.map((badge) => (
                  <div
                    key={badge.label}
                    className="flex items-center gap-2 bg-muted/50 rounded-full px-3 py-1.5"
                    title={badge.desc}
                  >
                    <span className="text-lg">{badge.icon}</span>
                    <span className="text-xs font-medium">{badge.label}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Monthly Trends */}
        <Card ref={reportRef}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Monthly Trends
              </CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={shareProgress}>
                  <Share2 className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={exportToPDF}>
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {monthlyTrends.length > 0 ? (
              <div className="space-y-3">
                {monthlyTrends.map((week, index) => {
                  const prevWeek = monthlyTrends[index - 1];
                  const trend = prevWeek 
                    ? week.rate > prevWeek.rate ? "up" : week.rate < prevWeek.rate ? "down" : "stable"
                    : "stable";
                  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
                  const trendColor = trend === "up" ? "text-green-500" : trend === "down" ? "text-red-500" : "text-muted-foreground";
                  
                  return (
                    <div key={week.label} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-muted-foreground w-16">{week.label}</span>
                        <div className="flex-1 h-2 w-24 bg-muted rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary rounded-full transition-all" 
                            style={{ width: `${week.rate}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{week.rate}%</span>
                        <TrendIcon className={`w-3 h-3 ${trendColor}`} />
                        {week.avgMood && (
                          <Badge variant="secondary" className="text-[10px]">
                            Mood: {week.avgMood.toFixed(1)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Start completing suggestions to see your trends!
              </p>
            )}
          </CardContent>
        </Card>

        {/* Streak Tracker */}
        <Card className="bg-gradient-to-br from-orange-500/10 to-amber-500/5 border-orange-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" />
              Streak Tracker
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600 flex items-center justify-center gap-1">
                  {streakData.currentStreak}
                  {streakData.currentStreak >= 3 && <Flame className="w-5 h-5 text-orange-500" />}
                </div>
                <div className="text-xs text-muted-foreground">Current Streak</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-amber-600">{streakData.longestStreak}</div>
                <div className="text-xs text-muted-foreground">Best Streak</div>
              </div>
            </div>
            {streakData.currentStreak > 0 && (
              <div className="mt-4 pt-3 border-t border-orange-500/20">
                <p className="text-xs text-muted-foreground mb-2">Last 7 active days:</p>
                <div className="flex justify-center gap-1">
                  {[...Array(7)].map((_, i) => {
                    const day = subDays(new Date(), 6 - i);
                    const hasActivity = streakData.streakDays.some(d => isSameDay(d, day));
                    return (
                      <div
                        key={i}
                        className={`w-8 h-8 rounded-md flex items-center justify-center text-xs ${
                          hasActivity 
                            ? "bg-orange-500 text-white" 
                            : "bg-muted/50 text-muted-foreground"
                        }`}
                        title={format(day, "MMM d")}
                      >
                        {format(day, "d")}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {streakData.currentStreak === 0 && (
              <p className="text-xs text-muted-foreground text-center mt-3">
                Complete a suggestion today to start your streak!
              </p>
            )}
          </CardContent>
        </Card>

        {/* Category Analytics */}
        {categoryAnalytics.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                Category Performance
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-3">
                {categoryAnalytics.map((cat) => {
                  const colors = categoryColors[cat.category] || categoryColors.other;
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className={`${colors.bg} ${colors.text} border-0 capitalize text-xs`}>
                            {cat.category}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {cat.completed}/{cat.total}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{cat.rate}%</span>
                          {cat.avgRating && (
                            <div className="flex items-center gap-0.5">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span className="text-xs text-muted-foreground">{cat.avgRating}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            cat.rate >= 70 ? "bg-green-500" : 
                            cat.rate >= 40 ? "bg-amber-500" : 
                            "bg-red-400"
                          }`}
                          style={{ width: `${cat.rate}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Suggestion List with Tabs */}
        <div>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
              <TabsTrigger value="completed" className="text-xs">Done</TabsTrigger>
              <TabsTrigger value="accepted" className="text-xs">Active</TabsTrigger>
              <TabsTrigger value="declined" className="text-xs">Skipped</TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab} className="mt-4">
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading...
                </div>
              ) : filteredSuggestions.length === 0 ? (
                <Card className="bg-muted/30 border-dashed">
                  <CardContent className="p-8 text-center">
                    <Sparkles className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      {activeTab === "all" 
                        ? "No suggestions yet. Start chatting with your AI Wellness Assistant!"
                        : `No ${activeTab} suggestions found.`}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div>
                  {filteredSuggestions.map((suggestion) => (
                    <SuggestionItem key={suggestion.id} suggestion={suggestion} />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <SuggestionFeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
        onSubmit={handleFeedbackSubmit}
        suggestionText={selectedSuggestion?.suggestion_text}
      />
    </AppLayout>
  );
};

export default SuggestionHistory;
