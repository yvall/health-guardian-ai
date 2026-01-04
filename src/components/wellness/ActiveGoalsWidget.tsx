import { useState } from "react";
import { ChevronRight, Target, Plus, Clock, Sparkles, Zap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useActiveGoals, useUpdateGoalProgress, useCreateGoal, WellnessGoal } from "@/hooks/useWellnessGamification";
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

const quickStartGoals = [
  { title: "5 minutes of deep breathing", category: "mindfulness", target_count: 3, period: "weekly" },
  { title: "Take a 15-min walk", category: "activity", target_count: 3, period: "weekly" },
  { title: "Connect with a friend", category: "social", target_count: 2, period: "weekly" },
  { title: "Get 7+ hours of sleep", category: "rest", target_count: 5, period: "weekly" },
  { title: "Write in journal", category: "reflection", target_count: 3, period: "weekly" },
];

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

export function ActiveGoalsWidget() {
  const navigate = useNavigate();
  const { data: activeGoals = [], isLoading } = useActiveGoals();
  const updateGoalProgress = useUpdateGoalProgress();
  const createGoal = useCreateGoal();
  const [customGoalOpen, setCustomGoalOpen] = useState(false);
  const [quickGoalOpen, setQuickGoalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    category: "mindfulness",
    target_count: 3,
    period: "weekly",
  });

  if (isLoading) {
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

  const handleQuickStart = async (goal: typeof quickStartGoals[0]) => {
    try {
      await createGoal.mutateAsync(goal);
      toast.success(`Goal "${goal.title}" created!`);
      setQuickGoalOpen(false);
    } catch (error) {
      toast.error("Failed to create goal");
    }
  };

  const handleCreateCustomGoal = async () => {
    if (!formData.title.trim()) {
      toast.error("Please enter a goal title");
      return;
    }
    try {
      await createGoal.mutateAsync(formData);
      toast.success("Goal created!");
      setCustomGoalOpen(false);
      setFormData({ title: "", category: "mindfulness", target_count: 3, period: "weekly" });
    } catch (error) {
      toast.error("Failed to create goal");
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
          <div className="flex items-center gap-1">
            {activeGoals.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7"
                    title="Add new goal"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setQuickGoalOpen(true)}>
                    <Zap className="w-4 h-4 mr-2 text-amber-500" />
                    Quick Goal
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setCustomGoalOpen(true)}>
                    <Target className="w-4 h-4 mr-2 text-primary" />
                    Custom Goal
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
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
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        {activeGoals.length === 0 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground text-center">
              Start with a quick goal or create your own
            </p>
            <div className="space-y-2">
              {quickStartGoals.map((goal, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start text-left h-auto py-2"
                  onClick={() => handleQuickStart(goal)}
                  disabled={createGoal.isPending}
                >
                  <Zap className="w-3 h-3 mr-2 text-amber-500 flex-shrink-0" />
                  <span className="truncate">{goal.title}</span>
                </Button>
              ))}
            </div>
            <Dialog open={customGoalOpen} onOpenChange={setCustomGoalOpen}>
              <DialogTrigger asChild>
                <Button variant="default" size="sm" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Custom Goal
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
                  <Button variant="outline" onClick={() => setCustomGoalOpen(false)}>Cancel</Button>
                  <Button onClick={handleCreateCustomGoal} disabled={createGoal.isPending}>
                    Create Goal
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        ) : (
          displayedGoals.map((goal) => (
            <GoalItem
              key={goal.id}
              goal={goal}
              onIncrement={() => handleIncrement(goal.id)}
              isIncrementing={updateGoalProgress.isPending}
            />
          ))
        )}
      </CardContent>

      {/* Quick Goal Dialog */}
      <Dialog open={quickGoalOpen} onOpenChange={setQuickGoalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Quick Start Goal
            </DialogTitle>
            <DialogDescription>
              Choose a pre-made goal to get started quickly
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            {quickStartGoals.map((goal, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                className="w-full justify-start text-left h-auto py-3"
                onClick={() => handleQuickStart(goal)}
                disabled={createGoal.isPending}
              >
                <div className="flex items-start gap-2 w-full">
                  <Zap className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="block">{goal.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {goal.target_count}x {goal.period} • {goal.category}
                    </span>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Custom Goal Dialog */}
      <Dialog open={customGoalOpen} onOpenChange={setCustomGoalOpen}>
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
            <Button variant="outline" onClick={() => setCustomGoalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateCustomGoal} disabled={createGoal.isPending}>
              Create Goal
            </Button>
          </div>
        </DialogContent>
      </Dialog>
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