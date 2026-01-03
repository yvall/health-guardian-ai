import { useState, useMemo } from "react";
import { Target, Plus, CheckCircle, XCircle, Clock, Sparkles, ChevronRight, PlusCircle, Trash2, RotateCcw, Archive, Star, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useActiveGoals, useExpiredGoals, useCreateGoal, useDeleteGoal, useUpdateGoalProgress, useResetGoal, WellnessGoal } from "@/hooks/useWellnessGamification";
import { WellnessSuggestion, useCompleteSuggestion, useDeclineSuggestion, useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { SuggestionFeedbackDialog } from "@/components/wellness-chat/SuggestionFeedbackDialog";
import { toast } from "sonner";
import { differenceInDays, differenceInHours, format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { triggerGoalCompletionCelebration } from "@/lib/confetti";

const categoryOptions = [
  { value: "mindfulness", label: "Mindfulness" },
  { value: "activity", label: "Physical Activity" },
  { value: "social", label: "Social Connection" },
  { value: "rest", label: "Rest & Recovery" },
  { value: "reflection", label: "Reflection" },
];

const periodOptions = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

// Preset goal templates
const goalTemplates = [
  { title: "7-Day Mindfulness Challenge", category: "mindfulness", target_count: 7, period: "weekly", icon: "🧘" },
  { title: "Weekly Activity Goal", category: "activity", target_count: 5, period: "weekly", icon: "🏃" },
  { title: "Social Connection Week", category: "social", target_count: 3, period: "weekly", icon: "👥" },
  { title: "Monthly Reflection Journey", category: "reflection", target_count: 10, period: "monthly", icon: "📝" },
  { title: "Rest & Recovery Week", category: "rest", target_count: 5, period: "weekly", icon: "😴" },
];

const categoryColors: Record<string, { bg: string; text: string }> = {
  mindfulness: { bg: "bg-green-500/10", text: "text-green-600" },
  activity: { bg: "bg-blue-500/10", text: "text-blue-600" },
  social: { bg: "bg-pink-500/10", text: "text-pink-600" },
  rest: { bg: "bg-purple-500/10", text: "text-purple-600" },
  reflection: { bg: "bg-amber-500/10", text: "text-amber-600" },
  other: { bg: "bg-muted", text: "text-muted-foreground" },
};

function getTimeRemaining(endDate: string | null): { text: string; urgent: boolean } {
  if (!endDate) return { text: "", urgent: false };
  const end = new Date(endDate);
  const now = new Date();
  
  if (end < now) return { text: "Expired", urgent: true };
  
  const daysLeft = differenceInDays(end, now);
  if (daysLeft > 2) return { text: `${daysLeft}d left`, urgent: false };
  if (daysLeft > 0) return { text: `${daysLeft}d left`, urgent: true };
  
  const hoursLeft = differenceInHours(end, now);
  return { text: `${hoursLeft}h left`, urgent: true };
}

interface UnifiedGoalsSuggestionsProps {
  activeSuggestions: WellnessSuggestion[];
  isLoading?: boolean;
}

export function UnifiedGoalsSuggestions({ activeSuggestions, isLoading }: UnifiedGoalsSuggestionsProps) {
  const navigate = useNavigate();
  const { data: goals = [], isLoading: goalsLoading } = useActiveGoals();
  const { data: expiredGoals = [] } = useExpiredGoals();
  const { data: allSuggestions = [] } = useSuggestionHistory();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const updateProgress = useUpdateGoalProgress();
  const resetGoal = useResetGoal();
  const completeSuggestion = useCompleteSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  
  const [open, setOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [suggestionTab, setSuggestionTab] = useState<string>("active");
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<WellnessSuggestion | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    category: "mindfulness",
    target_count: 3,
    period: "weekly",
  });

  // Filter suggestions by status
  const filteredSuggestions = useMemo(() => {
    if (suggestionTab === "active") return activeSuggestions;
    if (suggestionTab === "completed") return allSuggestions.filter(s => s.status === "completed");
    if (suggestionTab === "skipped") return allSuggestions.filter(s => s.status === "declined");
    return activeSuggestions;
  }, [suggestionTab, activeSuggestions, allSuggestions]);

  // Group suggestions by goal category (only for active)
  const groupedData = useMemo(() => {
    const goalCategories = new Set(goals.map(g => g.category));
    const matchedSuggestions = new Map<string, WellnessSuggestion[]>();
    const unmatchedSuggestions: WellnessSuggestion[] = [];

    activeSuggestions.forEach(suggestion => {
      if (goalCategories.has(suggestion.category)) {
        const existing = matchedSuggestions.get(suggestion.category) || [];
        matchedSuggestions.set(suggestion.category, [...existing, suggestion]);
      } else {
        unmatchedSuggestions.push(suggestion);
      }
    });

    return { matchedSuggestions, unmatchedSuggestions };
  }, [goals, activeSuggestions]);

  // Suggestion counts
  const suggestionCounts = useMemo(() => ({
    active: activeSuggestions.length,
    completed: allSuggestions.filter(s => s.status === "completed").length,
    skipped: allSuggestions.filter(s => s.status === "declined").length,
  }), [activeSuggestions, allSuggestions]);

  const handleCreate = async () => {
    if (!formData.title.trim()) {
      toast.error("Please enter a goal title");
      return;
    }
    try {
      await createGoal.mutateAsync(formData);
      toast.success("Goal created!");
      setOpen(false);
      setFormData({ title: "", category: "mindfulness", target_count: 3, period: "weekly" });
    } catch (error) {
      toast.error("Failed to create goal");
    }
  };

  const handleCreateFromTemplate = async (template: typeof goalTemplates[0]) => {
    try {
      await createGoal.mutateAsync({
        title: template.title,
        category: template.category,
        target_count: template.target_count,
        period: template.period,
      });
      toast.success(`Started: ${template.title}`);
      setTemplateOpen(false);
    } catch (error) {
      toast.error("Failed to create goal");
    }
  };

  const handleDelete = async (goalId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteGoal.mutateAsync(goalId);
      toast.success("Goal deleted");
    } catch (error) {
      toast.error("Failed to delete goal");
    }
  };

  const handleResetGoal = async (goalId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await resetGoal.mutateAsync(goalId);
      toast.success("Goal reset and restarted!");
    } catch (error) {
      toast.error("Failed to reset goal");
    }
  };

  const handleIncrementProgress = async (goal: WellnessGoal, e: React.MouseEvent) => {
    e.stopPropagation();
    if (goal.current_count >= goal.target_count) return;
    
    try {
      const result = await updateProgress.mutateAsync({ goalId: goal.id, increment: 1 });
      if (result.isCompleted) {
        triggerGoalCompletionCelebration();
        toast.success(`🎉 Goal completed: "${goal.title}"!`);
      } else {
        toast.success(`Progress: ${result.newCount}/${goal.target_count}`);
      }
    } catch (error) {
      toast.error("Failed to update progress");
    }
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

  const renderStars = (rating: number | null) => {
    if (!rating) return null;
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3 h-3 ${star <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`}
          />
        ))}
      </div>
    );
  };

  const SuggestionMiniCard = ({ suggestion, showActions = true }: { suggestion: WellnessSuggestion; showActions?: boolean }) => (
    <div className="bg-background/50 border border-border/50 rounded-lg p-3 space-y-2">
      <div className="flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-foreground line-clamp-2">{suggestion.suggestion_text}</p>
          {suggestion.rating && (
            <div className="mt-1">{renderStars(suggestion.rating)}</div>
          )}
        </div>
      </div>
      {showActions && suggestion.status === "accepted" && (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={() => handleSkip(suggestion.id)}
            disabled={declineSuggestion.isPending}
          >
            <XCircle className="w-3 h-3 mr-1" />
            Skip
          </Button>
          <Button
            size="sm"
            variant="default"
            className="h-7 px-2 text-xs"
            onClick={() => handleComplete(suggestion)}
            disabled={completeSuggestion.isPending}
          >
            <CheckCircle className="w-3 h-3 mr-1" />
            Done
          </Button>
        </div>
      )}
    </div>
  );

  const GoalCard = ({ goal, showExpiredActions = false }: { goal: WellnessGoal; showExpiredActions?: boolean }) => {
    const progress = (goal.current_count / goal.target_count) * 100;
    const timeInfo = getTimeRemaining(goal.end_date);
    const isExpired = timeInfo.text === "Expired";
    const isComplete = goal.current_count >= goal.target_count;
    const colors = categoryColors[goal.category] || categoryColors.other;
    const matchingSuggestions = groupedData.matchedSuggestions.get(goal.category) || [];

    return (
      <Card className={isExpired ? "border-destructive/30 bg-destructive/5" : "border-primary/20"}>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Target className={`w-4 h-4 flex-shrink-0 ${isExpired ? "text-destructive" : "text-primary"}`} />
              <span className="font-medium text-sm truncate">{goal.title}</span>
              {isComplete && (
                <Badge variant="default" className="bg-green-500 text-xs flex-shrink-0">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Done
                </Badge>
              )}
              {isExpired && !isComplete && (
                <Badge variant="destructive" className="text-xs flex-shrink-0">
                  Expired
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              {showExpiredActions && isExpired && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-7 h-7 text-primary hover:text-primary hover:bg-primary/10"
                  onClick={(e) => handleResetGoal(goal.id, e)}
                  disabled={resetGoal.isPending}
                  title="Restart goal"
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
              )}
              {!isComplete && !isExpired && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-7 h-7 text-primary hover:text-primary hover:bg-primary/10"
                  onClick={(e) => handleIncrementProgress(goal, e)}
                  disabled={updateProgress.isPending}
                  title="Add progress"
                >
                  <PlusCircle className="w-4 h-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="w-6 h-6 text-muted-foreground hover:text-destructive"
                onClick={(e) => handleDelete(goal.id, e)}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <Badge variant="secondary" className={`${colors.bg} ${colors.text} border-0 capitalize`}>
              {goal.category}
            </Badge>
            <span className="text-muted-foreground">{goal.current_count}/{goal.target_count}</span>
            {timeInfo.text && (
              <span className={`flex items-center gap-1 ${timeInfo.urgent ? 'text-destructive' : 'text-muted-foreground'}`}>
                <Clock className="w-3 h-3" />
                {timeInfo.text}
              </span>
            )}
          </div>
          
          <Progress value={progress} className="h-2" />

          {/* Matching suggestions under this goal (only for active goals) */}
          {!showExpiredActions && matchingSuggestions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border/50">
              <p className="text-xs text-muted-foreground">Related suggestions:</p>
              {matchingSuggestions.slice(0, 2).map(suggestion => (
                <SuggestionMiniCard key={suggestion.id} suggestion={suggestion} />
              ))}
              {matchingSuggestions.length > 2 && (
                <p className="text-xs text-muted-foreground text-center">
                  +{matchingSuggestions.length - 2} more
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (goalsLoading || isLoading) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          Loading...
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Goals & Suggestions
          </h3>
          <div className="flex gap-2">
            {/* Template Button */}
            <Dialog open={templateOpen} onOpenChange={setTemplateOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Zap className="w-4 h-4 mr-1" />
                  Quick Start
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Quick Start Goals</DialogTitle>
                  <DialogDescription>
                    Choose a preset challenge to get started quickly
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-4">
                  {goalTemplates.map((template, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      className="w-full justify-start h-auto py-3"
                      onClick={() => handleCreateFromTemplate(template)}
                      disabled={createGoal.isPending}
                    >
                      <span className="text-xl mr-3">{template.icon}</span>
                      <div className="text-left">
                        <p className="font-medium">{template.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {template.target_count} activities • {template.period}
                        </p>
                      </div>
                    </Button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>

            {/* Custom Goal Button */}
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="w-4 h-4 mr-1" />
                  Custom
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Custom Goal</DialogTitle>
                  <DialogDescription>
                    Set a personal wellness goal to track your progress
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Goal Title</Label>
                    <Input
                      placeholder="e.g., Complete 3 mindfulness activities"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) => setFormData({ ...formData, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map((cat) => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Period</Label>
                      <Select
                        value={formData.period}
                        onValueChange={(value) => setFormData({ ...formData, period: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {periodOptions.map((p) => (
                            <SelectItem key={p.value} value={p.value}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Target Count</Label>
                    <Input
                      type="number"
                      min={1}
                      max={30}
                      value={formData.target_count}
                      onChange={(e) => setFormData({ ...formData, target_count: parseInt(e.target.value) || 1 })}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreate} disabled={createGoal.isPending}>
                    Create Goal
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" size="sm" onClick={() => navigate("/mental/goals/history")}>
              History <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>

        {/* Active Goals with matching suggestions */}
        {goals.length > 0 ? (
          <div className="space-y-4">
            {goals.map(goal => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-6 text-center">
              <Target className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground mb-3">
                No active goals. Start a challenge or create your own!
              </p>
              <div className="flex gap-2 justify-center">
                <Button size="sm" variant="outline" onClick={() => setTemplateOpen(true)}>
                  <Zap className="w-4 h-4 mr-1" />
                  Quick Start
                </Button>
                <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Custom Goal
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Expired Goals Section */}
        {expiredGoals.length > 0 && (
          <Card className="border-destructive/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2 text-destructive">
                <Clock className="w-4 h-4" />
                Expired Goals ({expiredGoals.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {expiredGoals.slice(0, 2).map(goal => (
                <GoalCard key={goal.id} goal={goal} showExpiredActions />
              ))}
              {expiredGoals.length > 2 && (
                <Button 
                  variant="outline" 
                  className="w-full text-xs"
                  onClick={() => navigate("/mental/goals/history")}
                >
                  View all {expiredGoals.length} expired goals
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Suggestions Tabs */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                All Suggestions
              </CardTitle>
              <Button variant="ghost" size="sm" className="text-xs" onClick={() => navigate("/mental/progress/all")}>
                View All <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <Tabs value={suggestionTab} onValueChange={setSuggestionTab}>
              <TabsList className="grid w-full grid-cols-3 h-9">
                <TabsTrigger value="active" className="text-xs">Active ({suggestionCounts.active})</TabsTrigger>
                <TabsTrigger value="completed" className="text-xs">Done ({suggestionCounts.completed})</TabsTrigger>
                <TabsTrigger value="skipped" className="text-xs">Skipped ({suggestionCounts.skipped})</TabsTrigger>
              </TabsList>
              <TabsContent value={suggestionTab} className="mt-3 space-y-2">
                {filteredSuggestions.length === 0 ? (
                  suggestionTab === "active" ? (
                    <div className="text-center py-4">
                      <p className="text-sm text-muted-foreground mb-3">
                        Speak to AI Wellness Assistant to get a new suggestion
                      </p>
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => navigate("/mental/chat")}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Get Suggestion
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No {suggestionTab} suggestions.
                    </p>
                  )
                ) : (
                  <>
                    {filteredSuggestions.slice(0, 3).map(suggestion => (
                      <SuggestionMiniCard 
                        key={suggestion.id} 
                        suggestion={suggestion} 
                        showActions={suggestionTab === "active"}
                      />
                    ))}
                    {filteredSuggestions.length > 3 && (
                      <Button 
                        variant="outline" 
                        className="w-full text-xs"
                        onClick={() => navigate("/mental/progress/all")}
                      >
                        View all {filteredSuggestions.length} suggestions
                      </Button>
                    )}
                  </>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <SuggestionFeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
        onSubmit={handleFeedbackSubmit}
        suggestionText={selectedSuggestion?.suggestion_text}
      />
    </>
  );
}