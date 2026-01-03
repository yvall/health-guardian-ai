import { ChevronRight, Target, Plus, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useActiveGoals, useUpdateGoalProgress, WellnessGoal } from "@/hooks/useWellnessGamification";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { differenceInDays, differenceInHours } from "date-fns";
import { triggerGoalCompletionCelebration } from "@/lib/confetti";

const categoryColors: Record<string, { bg: string; text: string }> = {
  mindfulness: { bg: "bg-green-500/10", text: "text-green-600" },
  activity: { bg: "bg-blue-500/10", text: "text-blue-600" },
  social: { bg: "bg-pink-500/10", text: "text-pink-600" },
  rest: { bg: "bg-purple-500/10", text: "text-purple-600" },
  reflection: { bg: "bg-amber-500/10", text: "text-amber-600" },
  other: { bg: "bg-muted", text: "text-muted-foreground" },
};

export function ActiveGoalsWidget() {
  const navigate = useNavigate();
  const { data: activeGoals = [], isLoading } = useActiveGoals();
  const updateGoalProgress = useUpdateGoalProgress();

  if (isLoading) {
    return null;
  }

  if (activeGoals.length === 0) {
    return null;
  }

  const handleIncrement = async (goalId: string) => {
    try {
      const result = await updateGoalProgress.mutateAsync({ goalId, increment: 1 });
      if (result.isCompleted) {
        triggerGoalCompletionCelebration();
        toast.success(`🎉 Goal completed: "${result.goalTitle}"!`);
      } else {
        toast.success("Progress updated!");
      }
    } catch (error) {
      toast.error("Failed to update progress");
    }
  };

  // Show max 3 active goals in the widget
  const displayedGoals = activeGoals.slice(0, 3);

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            Active Goals
          </CardTitle>
          {activeGoals.length > 3 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs h-7 px-2"
              onClick={() => navigate("/mental/goals/history")}
            >
              View all ({activeGoals.length})
              <ChevronRight className="w-3 h-3 ml-1" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
          {displayedGoals.map((goal) => (
            <GoalItem
              key={goal.id}
              goal={goal}
              onIncrement={() => handleIncrement(goal.id)}
              isIncrementing={updateGoalProgress.isPending}
            />
          ))}
        </CardContent>
      </Card>
  );
}

function GoalItem({ 
  goal, 
  onIncrement,
  isIncrementing,
}: { 
  goal: WellnessGoal;
  onIncrement: () => void;
  isIncrementing: boolean;
}) {
  const colors = categoryColors[goal.category] || categoryColors.other;
  const progress = Math.min((goal.current_count / goal.target_count) * 100, 100);
  
  // Calculate time remaining
  const getTimeRemaining = () => {
    if (!goal.end_date) return null;
    const endDate = new Date(goal.end_date);
    const now = new Date();
    const daysRemaining = differenceInDays(endDate, now);
    const hoursRemaining = differenceInHours(endDate, now);
    
    if (daysRemaining <= 0 && hoursRemaining <= 0) return null;
    if (daysRemaining === 0) return `${hoursRemaining}h left`;
    if (daysRemaining === 1) return "1 day left";
    return `${daysRemaining} days left`;
  };

  const timeRemaining = getTimeRemaining();
  const isUrgent = goal.end_date && differenceInDays(new Date(goal.end_date), new Date()) <= 1;

  return (
    <div className="bg-muted/30 rounded-lg p-3">
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-foreground font-medium line-clamp-1">
            {goal.title}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" className={`${colors.bg} ${colors.text} border-0 capitalize text-xs`}>
              {goal.category}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {goal.current_count}/{goal.target_count}
            </span>
            {timeRemaining && (
              <span className={`text-xs flex items-center gap-1 ${isUrgent ? "text-amber-600" : "text-muted-foreground"}`}>
                <Clock className="w-3 h-3" />
                {timeRemaining}
              </span>
            )}
          </div>
        </div>
        {goal.current_count < goal.target_count && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={onIncrement}
            disabled={isIncrementing}
            title="Add progress"
          >
            <Plus className="w-4 h-4" />
          </Button>
        )}
      </div>
      <Progress value={progress} className="h-1.5" />
    </div>
  );
}