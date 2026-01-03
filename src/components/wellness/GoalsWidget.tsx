import { useState } from "react";
import { Target, Plus, Check, Trash2, Clock, PlusCircle } from "lucide-react";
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
import { toast } from "sonner";
import { differenceInDays, differenceInHours } from "date-fns";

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

export function GoalsWidget() {
  const { data: goals = [], isLoading } = useActiveGoals();
  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();
  const updateProgress = useUpdateGoalProgress();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    category: "mindfulness",
    target_count: 3,
    period: "weekly",
  });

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

  const handleDelete = async (goalId: string) => {
    try {
      await deleteGoal.mutateAsync(goalId);
      toast.success("Goal deleted");
    } catch (error) {
      toast.error("Failed to delete goal");
    }
  };

  const handleIncrementProgress = async (goal: WellnessGoal) => {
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

  if (isLoading) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            My Goals
          </CardTitle>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <Plus className="w-4 h-4" />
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
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {goals.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            No active goals. Create one to track your progress!
          </p>
        ) : (
          <div className="space-y-3">
            {goals.slice(0, 3).map((goal) => {
              const progress = (goal.current_count / goal.target_count) * 100;
              const timeRemaining = getTimeRemaining(goal.end_date);
              const isExpired = timeRemaining === "Expired";
              const isComplete = goal.current_count >= goal.target_count;
              
              return (
                <div key={goal.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{goal.title}</p>
                        {isComplete && (
                          <Badge variant="default" className="text-xs bg-green-500">
                            <Check className="w-3 h-3 mr-1" />
                            Done
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-xs capitalize">
                          {goal.category}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {goal.current_count}/{goal.target_count}
                        </span>
                        {timeRemaining && (
                          <span className={`text-xs flex items-center gap-1 ${isExpired ? 'text-destructive' : 'text-muted-foreground'}`}>
                            <Clock className="w-3 h-3" />
                            {timeRemaining}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {!isComplete && !isExpired && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-7 h-7 text-primary hover:text-primary hover:bg-primary/10"
                          onClick={() => handleIncrementProgress(goal)}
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
                        onClick={() => handleDelete(goal.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}