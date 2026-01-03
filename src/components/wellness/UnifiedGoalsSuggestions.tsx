import { useState, useMemo } from "react";
import { Target, Plus, CheckCircle, XCircle, Clock, Sparkles, ChevronRight, PlusCircle, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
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
import { useActiveGoals, useCreateGoal, useDeleteGoal, useUpdateGoalProgress, WellnessGoal } from "@/hooks/useWellnessGamification";
import { WellnessSuggestion, useCompleteSuggestion, useDeclineSuggestion } from "@/hooks/useWellnessSuggestions";
import { SuggestionFeedbackDialog } from "@/components/wellness-chat/SuggestionFeedbackDialog";
import { toast } from "sonner";
import { differenceInDays, differenceInHours, format } from "date-fns";
import { useNavigate } from "react-router-dom";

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

const categoryColors: Record<string, { bg: string; text: string }> = {
  mindfulness: { bg: "bg-green-500/10", text: "text-green-600" },
  activity: { bg: "bg-blue-500/10", text: "text-blue-600" },
  social: { bg: "bg-pink-500/10", text: "text-pink-600" },
  rest: { bg: "bg-purple-500/10", text: "text-purple-600" },
  reflection: { bg: "bg-amber-500/10", text: "text-amber-600" },
  other: { bg: "bg-muted", text: "text-muted-foreground" },
};

function getTimeRemaining(endDate: string | null): string {
  if (!endDate) return "";
  const end = new Date(endDate);
  const now = new Date();
  
  if (end < now) return "Expired";
  
  const daysLeft = differenceInDays(end, now);
  if (daysLeft > 0) return `${daysLeft}d left`;
  
  const hoursLeft = differenceInHours(end, now);
  return `${hoursLeft}h left`;
}

interface UnifiedGoalsSuggestionsProps {
  activeSuggestions: WellnessSuggestion[];
  isLoading?: boolean;
}

export function UnifiedGoalsSuggestions({ activeSuggestions, isLoading }: UnifiedGoalsSuggestionsProps) {
  const navigate = useNavigate();
  const { data: goals = [], isLoading: goalsLoading } = useActiveGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const updateProgress = useUpdateGoalProgress();
  const completeSuggestion = useCompleteSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  
  const [open, setOpen] = useState(false);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<WellnessSuggestion | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    category: "mindfulness",
    target_count: 3,
    period: "weekly",
  });

  // Group suggestions by goal category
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

  const handleDelete = async (goalId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteGoal.mutateAsync(goalId);
      toast.success("Goal deleted");
    } catch (error) {
      toast.error("Failed to delete goal");
    }
  };

  const handleIncrementProgress = async (goal: WellnessGoal, e: React.MouseEvent) => {
    e.stopPropagation();
    if (goal.current_count >= goal.target_count) return;
    
    try {
      const result = await updateProgress.mutateAsync({ goalId: goal.id, increment: 1 });
      if (result.isCompleted) {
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

  const SuggestionMiniCard = ({ suggestion }: { suggestion: WellnessSuggestion }) => (
    <div className="bg-background/50 border border-border/50 rounded-lg p-3 space-y-2">
      <div className="flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
        <p className="text-sm text-foreground line-clamp-2 flex-1">{suggestion.suggestion_text}</p>
      </div>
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
    </div>
  );

  const GoalCard = ({ goal }: { goal: WellnessGoal }) => {
    const progress = (goal.current_count / goal.target_count) * 100;
    const timeRemaining = getTimeRemaining(goal.end_date);
    const isExpired = timeRemaining === "Expired";
    const isComplete = goal.current_count >= goal.target_count;
    const colors = categoryColors[goal.category] || categoryColors.other;
    const matchingSuggestions = groupedData.matchedSuggestions.get(goal.category) || [];

    return (
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Target className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="font-medium text-sm truncate">{goal.title}</span>
              {isComplete && (
                <Badge variant="default" className="bg-green-500 text-xs flex-shrink-0">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Done
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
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
          <div className="flex items-center gap-2 text-xs">
            <Badge variant="secondary" className={`${colors.bg} ${colors.text} border-0 capitalize`}>
              {goal.category}
            </Badge>
            <span className="text-muted-foreground">{goal.current_count}/{goal.target_count}</span>
            {timeRemaining && (
              <span className={`flex items-center gap-1 ${isExpired ? 'text-destructive' : 'text-muted-foreground'}`}>
                <Clock className="w-3 h-3" />
                {timeRemaining}
              </span>
            )}
          </div>
          
          <Progress value={progress} className="h-2" />

          {/* Matching suggestions under this goal */}
          {matchingSuggestions.length > 0 && (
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
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Goals & Suggestions
          </h3>
          <div className="flex gap-2">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Plus className="w-4 h-4 mr-1" />
                  New Goal
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Wellness Goal</DialogTitle>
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
            <Button variant="ghost" size="sm" onClick={() => navigate("/mental/progress/all")}>
              View All <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>

        {/* Goals with their matching suggestions */}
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
                No active goals. Create one to track your wellness progress!
              </p>
              <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
                <Plus className="w-4 h-4 mr-1" />
                Create Goal
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Unmatched suggestions (suggestions without a matching goal) */}
        {groupedData.unmatchedSuggestions.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Other Active Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {groupedData.unmatchedSuggestions.slice(0, 3).map(suggestion => (
                <div key={suggestion.id} className="flex items-start gap-2 bg-muted/30 rounded-lg p-3">
                  <Badge variant="secondary" className={`${categoryColors[suggestion.category]?.bg} ${categoryColors[suggestion.category]?.text} border-0 capitalize text-xs flex-shrink-0`}>
                    {suggestion.category}
                  </Badge>
                  <p className="text-sm text-foreground line-clamp-2 flex-1">{suggestion.suggestion_text}</p>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0"
                      onClick={() => handleSkip(suggestion.id)}
                      disabled={declineSuggestion.isPending}
                    >
                      <XCircle className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="default"
                      className="h-7 w-7 p-0"
                      onClick={() => handleComplete(suggestion)}
                      disabled={completeSuggestion.isPending}
                    >
                      <CheckCircle className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {groupedData.unmatchedSuggestions.length > 3 && (
                <Button 
                  variant="outline" 
                  className="w-full text-xs"
                  onClick={() => navigate("/mental/progress/all")}
                >
                  View all {groupedData.unmatchedSuggestions.length} suggestions
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Empty state when no goals and no suggestions */}
        {goals.length === 0 && activeSuggestions.length === 0 && (
          <Card className="bg-muted/30 border-dashed">
            <CardContent className="p-6 text-center">
              <Sparkles className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                No active suggestions. Chat with your wellness assistant to get personalized recommendations!
              </p>
            </CardContent>
          </Card>
        )}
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