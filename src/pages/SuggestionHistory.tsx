import { useState, useMemo } from "react";
import { Trophy, Star, ChevronDown, ChevronUp, CheckCircle, XCircle, Clock, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSuggestionHistory, useCompleteSuggestion, useDeclineSuggestion, WellnessSuggestion } from "@/hooks/useWellnessSuggestions";
import { SuggestionFeedbackDialog } from "@/components/wellness-chat/SuggestionFeedbackDialog";
import { format } from "date-fns";
import { toast } from "sonner";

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

const SuggestionHistory = () => {
  const { t } = useTranslation();
  const { data: suggestions = [], isLoading } = useSuggestionHistory();
  const completeSuggestion = useCompleteSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  const [activeTab, setActiveTab] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<WellnessSuggestion | null>(null);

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

  // Filter suggestions based on active tab
  const filteredSuggestions = useMemo(() => {
    if (activeTab === "all") return suggestions;
    return suggestions.filter(s => s.status === activeTab);
  }, [suggestions, activeTab]);

  // Achievement badges based on completion
  const achievements = useMemo(() => {
    const badges = [];
    if (stats.completed >= 1) badges.push({ label: "First Step", icon: "🌱", desc: "Completed your first suggestion" });
    if (stats.completed >= 5) badges.push({ label: "Committed", icon: "💪", desc: "Completed 5 suggestions" });
    if (stats.completed >= 10) badges.push({ label: "Wellness Warrior", icon: "🏆", desc: "Completed 10 suggestions" });
    if (stats.completed >= 25) badges.push({ label: "Master", icon: "👑", desc: "Completed 25 suggestions" });
    if (stats.avgRating && parseFloat(stats.avgRating) >= 4) badges.push({ label: "High Standards", icon: "⭐", desc: "Average rating of 4+ stars" });
    return badges;
  }, [stats]);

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
      <PageHeader title="My Progress" subtitle="Track your wellness journey" />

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
