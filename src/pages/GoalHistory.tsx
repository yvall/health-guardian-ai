import { useMemo, useState } from "react";
import { Target, CheckCircle, XCircle, Clock, ChevronLeft, RotateCcw, Trash2, Calendar, Filter } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGoalHistory, useDeleteGoal, useResetGoal, WellnessGoal } from "@/hooks/useWellnessGamification";
import { toast } from "sonner";
import { format, differenceInDays, differenceInHours, subDays, subMonths, isAfter } from "date-fns";

const categoryColors: Record<string, { bg: string; text: string }> = {
  mindfulness: { bg: "bg-green-500/10", text: "text-green-600" },
  activity: { bg: "bg-blue-500/10", text: "text-blue-600" },
  social: { bg: "bg-pink-500/10", text: "text-pink-600" },
  rest: { bg: "bg-purple-500/10", text: "text-purple-600" },
  reflection: { bg: "bg-amber-500/10", text: "text-amber-600" },
  other: { bg: "bg-muted", text: "text-muted-foreground" },
};

function getGoalStatus(goal: WellnessGoal): "completed" | "expired" | "active" {
  if (goal.is_completed) return "completed";
  if (goal.end_date && new Date(goal.end_date) < new Date()) return "expired";
  return "active";
}

type TimePeriod = "week" | "month" | "all";
type CategoryFilter = "all" | "mindfulness" | "activity" | "social" | "rest" | "reflection";

const categoryOptions: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All Categories" },
  { value: "mindfulness", label: "Mindfulness" },
  { value: "activity", label: "Activity" },
  { value: "social", label: "Social" },
  { value: "rest", label: "Rest" },
  { value: "reflection", label: "Reflection" },
];

const GoalHistory = () => {
  const navigate = useNavigate();
  const { data: goals = [], isLoading } = useGoalHistory();
  const deleteGoal = useDeleteGoal();
  const resetGoal = useResetGoal();
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  // Filter goals based on time period and category
  const filteredGoals = useMemo(() => {
    let filtered = goals;
    
    // Time filter
    if (timePeriod !== "all") {
      const now = new Date();
      const cutoffDate = timePeriod === "week" ? subDays(now, 7) : subMonths(now, 1);
      filtered = filtered.filter(g => isAfter(new Date(g.created_at), cutoffDate));
    }
    
    // Category filter
    if (categoryFilter !== "all") {
      filtered = filtered.filter(g => g.category === categoryFilter);
    }
    
    return filtered;
  }, [goals, timePeriod, categoryFilter]);

  const stats = useMemo(() => {
    const completed = filteredGoals.filter(g => g.is_completed).length;
    const expired = filteredGoals.filter(g => !g.is_completed && g.end_date && new Date(g.end_date) < new Date()).length;
    const active = filteredGoals.filter(g => !g.is_completed && (!g.end_date || new Date(g.end_date) >= new Date())).length;
    const total = filteredGoals.length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { completed, expired, active, total, completionRate };
  }, [filteredGoals]);

  const groupedGoals = useMemo(() => ({
    completed: filteredGoals.filter(g => g.is_completed),
    expired: filteredGoals.filter(g => !g.is_completed && g.end_date && new Date(g.end_date) < new Date()),
    active: filteredGoals.filter(g => !g.is_completed && (!g.end_date || new Date(g.end_date) >= new Date())),
  }), [filteredGoals]);

  const handleDelete = async (goalId: string) => {
    try {
      await deleteGoal.mutateAsync(goalId);
      toast.success("Goal deleted");
    } catch (error) {
      toast.error("Failed to delete goal");
    }
  };

  const handleReset = async (goalId: string) => {
    try {
      await resetGoal.mutateAsync(goalId);
      toast.success("Goal reset and restarted!");
    } catch (error) {
      toast.error("Failed to reset goal");
    }
  };

  const GoalCard = ({ goal }: { goal: WellnessGoal }) => {
    const status = getGoalStatus(goal);
    const progress = (goal.current_count / goal.target_count) * 100;
    const colors = categoryColors[goal.category] || categoryColors.other;

    return (
      <Card className={
        status === "completed" ? "border-green-500/30 bg-green-500/5" :
        status === "expired" ? "border-destructive/30 bg-destructive/5" :
        "border-primary/20"
      }>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Target className={`w-4 h-4 flex-shrink-0 ${
                  status === "completed" ? "text-green-600" :
                  status === "expired" ? "text-destructive" :
                  "text-primary"
                }`} />
                <span className="font-medium text-sm truncate">{goal.title}</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="secondary" className={`${colors.bg} ${colors.text} border-0 capitalize text-xs`}>
                  {goal.category}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {goal.current_count}/{goal.target_count}
                </span>
                {status === "completed" && (
                  <Badge variant="default" className="bg-green-500 text-xs">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Completed
                  </Badge>
                )}
                {status === "expired" && (
                  <Badge variant="destructive" className="text-xs">
                    <XCircle className="w-3 h-3 mr-1" />
                    Expired
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {status === "expired" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-7 h-7 text-primary"
                  onClick={() => handleReset(goal.id)}
                  disabled={resetGoal.isPending}
                  title="Restart goal"
                >
                  <RotateCcw className="w-4 h-4" />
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
          
          <Progress value={progress} className="h-2 mb-2" />
          
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Started: {format(new Date(goal.start_date), "MMM d, yyyy")}</span>
            {goal.end_date && (
              <span>
                {status === "completed" ? "Completed" : status === "expired" ? "Ended" : "Due"}: {format(new Date(goal.end_date), "MMM d, yyyy")}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <AppLayout>
      <PageHeader title="Goal History" subtitle="Track your wellness goal journey" showBack />

      <div className="px-4 py-6 space-y-6">
        {/* Filters */}
        <div className="space-y-3">
          {/* Time Period Filter */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            <div className="flex gap-1">
              {(["week", "month", "all"] as TimePeriod[]).map((period) => (
                <Button
                  key={period}
                  variant={timePeriod === period ? "default" : "outline"}
                  size="sm"
                  onClick={() => setTimePeriod(period)}
                  className="text-xs h-7"
                >
                  {period === "week" ? "This Week" : period === "month" ? "This Month" : "All Time"}
                </Button>
              ))}
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as CategoryFilter)}>
              <SelectTrigger className="w-[180px] h-8 text-xs">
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
        </div>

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
              <div className="text-xs text-muted-foreground">Success Rate</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-foreground">{stats.active}</div>
              <div className="text-xs text-muted-foreground">Active</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-destructive/10 to-destructive/5 border-destructive/20">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-destructive">{stats.expired}</div>
              <div className="text-xs text-muted-foreground">Expired</div>
            </CardContent>
          </Card>
        </div>

        {/* Goal List with Tabs */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              All Goals
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <Tabs defaultValue="completed">
              <TabsList className="grid w-full grid-cols-3 h-9">
                <TabsTrigger value="completed" className="text-xs">
                  Completed ({stats.completed})
                </TabsTrigger>
                <TabsTrigger value="expired" className="text-xs">
                  Expired ({stats.expired})
                </TabsTrigger>
                <TabsTrigger value="active" className="text-xs">
                  Active ({stats.active})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="completed" className="mt-4 space-y-3">
                {groupedGoals.completed.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No completed goals yet. Keep working on your wellness journey!
                  </p>
                ) : (
                  groupedGoals.completed.map(goal => (
                    <GoalCard key={goal.id} goal={goal} />
                  ))
                )}
              </TabsContent>

              <TabsContent value="expired" className="mt-4 space-y-3">
                {groupedGoals.expired.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No expired goals. Great job staying on track!
                  </p>
                ) : (
                  groupedGoals.expired.map(goal => (
                    <GoalCard key={goal.id} goal={goal} />
                  ))
                )}
              </TabsContent>

              <TabsContent value="active" className="mt-4 space-y-3">
                {groupedGoals.active.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No active goals. Create one to start tracking!
                  </p>
                ) : (
                  groupedGoals.active.map(goal => (
                    <GoalCard key={goal.id} goal={goal} />
                  ))
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

export default GoalHistory;