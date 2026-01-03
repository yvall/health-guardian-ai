import { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, CheckCircle, XCircle, Clock, Star, Sparkles, Calendar } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSuggestionHistory, useCompleteSuggestion, useDeclineSuggestion, WellnessSuggestion } from "@/hooks/useWellnessSuggestions";
import { SuggestionFeedbackDialog } from "@/components/wellness-chat/SuggestionFeedbackDialog";
import { format, subDays, subMonths, isAfter } from "date-fns";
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

type TimePeriod = "week" | "month" | "all";

const AllSuggestions = () => {
  const { data: allSuggestions = [], isLoading } = useSuggestionHistory();
  const completeSuggestion = useCompleteSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<WellnessSuggestion | null>(null);
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("all");

  // Filter suggestions by time period
  const suggestions = useMemo(() => {
    if (timePeriod === "all") return allSuggestions;
    
    const cutoffDate = timePeriod === "week" 
      ? subDays(new Date(), 7) 
      : subMonths(new Date(), 1);
    
    return allSuggestions.filter(s => isAfter(new Date(s.created_at), cutoffDate));
  }, [allSuggestions, timePeriod]);

  // Calculate stats like GoalHistory
  const stats = useMemo(() => {
    const completed = suggestions.filter(s => s.status === "completed").length;
    const active = suggestions.filter(s => s.status === "accepted" || s.status === "pending").length;
    const skipped = suggestions.filter(s => s.status === "declined").length;
    const total = suggestions.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const ratingsSum = suggestions
      .filter(s => s.rating)
      .reduce((acc, s) => acc + (s.rating || 0), 0);
    const ratingsCount = suggestions.filter(s => s.rating).length;
    const avgRating = ratingsCount > 0 ? (ratingsSum / ratingsCount).toFixed(1) : null;

    return { completed, active, skipped, total, completionRate, avgRating };
  }, [suggestions]);

  // Group suggestions like GoalHistory groups goals
  const groupedSuggestions = useMemo(() => ({
    completed: suggestions.filter(s => s.status === "completed"),
    active: suggestions.filter(s => s.status === "accepted" || s.status === "pending"),
    skipped: suggestions.filter(s => s.status === "declined"),
  }), [suggestions]);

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

  const SuggestionCard = ({ suggestion }: { suggestion: WellnessSuggestion }) => {
    const StatusIcon = statusIcons[suggestion.status];
    const colors = categoryColors[suggestion.category] || categoryColors.other;
    const isExpanded = expandedId === suggestion.id;
    const isActive = suggestion.status === "accepted" || suggestion.status === "pending";
    const isCompleted = suggestion.status === "completed";
    const isSkipped = suggestion.status === "declined";

    return (
      <Card className={
        isCompleted ? "border-green-500/30 bg-green-500/5" :
        isSkipped ? "border-muted/30 bg-muted/5" :
        "border-primary/20"
      }>
        <CardContent className="p-4">
          <div 
            className="flex items-start justify-between cursor-pointer"
            onClick={() => setExpandedId(isExpanded ? null : suggestion.id)}
          >
            <div className="flex items-start gap-3 flex-1 min-w-0">
              <div className={`w-8 h-8 rounded-lg ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                <StatusIcon className={`w-4 h-4 ${
                  isCompleted ? "text-green-600" :
                  isSkipped ? "text-muted-foreground" :
                  colors.text
                }`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm text-foreground ${isExpanded ? '' : 'line-clamp-2'}`}>
                  {suggestion.suggestion_text}
                </p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <Badge variant="secondary" className={`${colors.bg} ${colors.text} border-0 capitalize text-xs`}>
                    {suggestion.category}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(suggestion.created_at), "MMM d, yyyy")}
                  </span>
                  {isCompleted && (
                    <Badge variant="default" className="bg-green-500 text-xs">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Completed
                    </Badge>
                  )}
                  {isSkipped && (
                    <Badge variant="secondary" className="text-xs">
                      <XCircle className="w-3 h-3 mr-1" />
                      Skipped
                    </Badge>
                  )}
                  {suggestion.rating && renderStars(suggestion.rating)}
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="w-6 h-6 flex-shrink-0">
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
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
                    Complete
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
              
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Created: {format(new Date(suggestion.created_at), "MMM d, yyyy")}</span>
                {suggestion.completed_at && (
                  <span>Completed: {format(new Date(suggestion.completed_at), "MMM d, yyyy")}</span>
                )}
                {suggestion.declined_at && (
                  <span>Skipped: {format(new Date(suggestion.declined_at), "MMM d, yyyy")}</span>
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
      <PageHeader title="Suggestion History" subtitle="Track your wellness suggestion journey" showBack />

      <div className="px-4 py-6 space-y-6">
        {/* Time Period Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">Time Period</span>
          </div>
          <div className="flex rounded-lg border border-border overflow-hidden">
            <Button
              variant={timePeriod === "week" ? "default" : "ghost"}
              size="sm"
              className="h-7 rounded-none text-xs"
              onClick={() => setTimePeriod("week")}
            >
              Week
            </Button>
            <Button
              variant={timePeriod === "month" ? "default" : "ghost"}
              size="sm"
              className="h-7 rounded-none text-xs border-x border-border"
              onClick={() => setTimePeriod("month")}
            >
              Month
            </Button>
            <Button
              variant={timePeriod === "all" ? "default" : "ghost"}
              size="sm"
              className="h-7 rounded-none text-xs"
              onClick={() => setTimePeriod("all")}
            >
              All Time
            </Button>
          </div>
        </div>

        {/* Stats Overview - Match GoalHistory style */}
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
              <div className="text-3xl font-bold text-foreground">{stats.active}</div>
              <div className="text-xs text-muted-foreground">Active</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-muted/50 to-muted/30">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-muted-foreground">{stats.skipped}</div>
              <div className="text-xs text-muted-foreground">Skipped</div>
            </CardContent>
          </Card>
        </div>

        {/* Suggestion List with Tabs - Match GoalHistory style */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              {timePeriod === "week" ? "This Week's" : timePeriod === "month" ? "This Month's" : "All"} Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : suggestions.length === 0 ? (
              <div className="text-center py-8">
                <Sparkles className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No suggestions yet. Start chatting with your AI Wellness Assistant!
                </p>
              </div>
            ) : (
              <Tabs defaultValue="completed">
                <TabsList className="grid w-full grid-cols-3 h-9">
                  <TabsTrigger value="completed" className="text-xs">
                    Completed ({stats.completed})
                  </TabsTrigger>
                  <TabsTrigger value="active" className="text-xs">
                    Active ({stats.active})
                  </TabsTrigger>
                  <TabsTrigger value="skipped" className="text-xs">
                    Skipped ({stats.skipped})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="completed" className="mt-4 space-y-3">
                  {groupedSuggestions.completed.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No completed suggestions yet. Keep working on your wellness!
                    </p>
                  ) : (
                    groupedSuggestions.completed.map(suggestion => (
                      <SuggestionCard key={suggestion.id} suggestion={suggestion} />
                    ))
                  )}
                </TabsContent>

                <TabsContent value="active" className="mt-4 space-y-3">
                  {groupedSuggestions.active.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No active suggestions. Chat with your AI Wellness Assistant for new ones!
                    </p>
                  ) : (
                    groupedSuggestions.active.map(suggestion => (
                      <SuggestionCard key={suggestion.id} suggestion={suggestion} />
                    ))
                  )}
                </TabsContent>

                <TabsContent value="skipped" className="mt-4 space-y-3">
                  {groupedSuggestions.skipped.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      No skipped suggestions. Great job staying committed!
                    </p>
                  ) : (
                    groupedSuggestions.skipped.map(suggestion => (
                      <SuggestionCard key={suggestion.id} suggestion={suggestion} />
                    ))
                  )}
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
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

export default AllSuggestions;