import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Calendar, Clock, CheckCircle2, Play, ChevronRight, Sparkles, Target } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useWellnessPlans,
  useUserWellnessPlans,
  useActiveWellnessPlan,
  useStartWellnessPlan,
  useQuitWellnessPlan,
} from "@/hooks/useWellnessPlans";

const WellnessPlans = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: plans, isLoading: plansLoading } = useWellnessPlans();
  const { data: userPlans, isLoading: userPlansLoading } = useUserWellnessPlans();
  const { data: activePlanData } = useActiveWellnessPlan();
  const startPlan = useStartWellnessPlan();
  const quitPlan = useQuitWellnessPlan();

  const [confirmQuit, setConfirmQuit] = useState<string | null>(null);
  const [confirmStart, setConfirmStart] = useState<string | null>(null);

  const activePlan = userPlans?.find((up) => up.is_active);
  const completedPlans = userPlans?.filter((up) => up.completed_at) || [];

  const getDifficultyColor = (difficulty: string | null) => {
    switch (difficulty) {
      case "beginner":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "intermediate":
        return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "advanced":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "stress":
        return "😌";
      case "mindfulness":
        return "🧘";
      case "sleep":
        return "😴";
      case "mood":
        return "😊";
      case "fitness":
        return "💪";
      default:
        return "✨";
    }
  };

  const handleStart = async (planId: string) => {
    await startPlan.mutateAsync(planId);
    setConfirmStart(null);
  };

  if (plansLoading || userPlansLoading) {
    return (
      <AppLayout>
        <PageHeader title="Wellness Plans" subtitle="Structured programs for your wellbeing" showBack />
        <div className="px-4 py-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader title="Wellness Plans" subtitle="Structured programs for your wellbeing" showBack />

      <div className="px-4 py-6">
        <Tabs defaultValue={activePlan ? "active" : "browse"} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="active" className="gap-1">
              <Play className="w-4 h-4" />
              My Plans
            </TabsTrigger>
            <TabsTrigger value="browse" className="gap-1">
              <Sparkles className="w-4 h-4" />
              Browse
            </TabsTrigger>
          </TabsList>

          {/* Active Plans */}
          <TabsContent value="active" className="mt-4 space-y-4">
            {activePlan && activePlanData ? (
              <Card className="border-primary/50">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge className="mb-2">Active</Badge>
                      <CardTitle className="text-lg flex items-center gap-2">
                        {getCategoryIcon(activePlan.plan.category)}
                        {activePlan.plan.title}
                      </CardTitle>
                      <CardDescription>{activePlan.plan.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Day {activePlan.current_day} of {activePlan.plan.duration_days}</span>
                      <span className="font-medium">
                        {Math.round((activePlan.completed_days.length / activePlan.plan.duration_days) * 100)}%
                      </span>
                    </div>
                    <Progress
                      value={(activePlan.completed_days.length / activePlan.plan.duration_days) * 100}
                    />
                  </div>

                  {activePlanData.todayTasks && (
                    <div className="p-3 bg-muted/50 rounded-lg">
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <Target className="w-4 h-4 text-primary" />
                        Today: {activePlanData.todayTasks.title}
                      </h4>
                      <div className="space-y-2">
                        {activePlanData.todayTasks.tasks.map((task, index) => {
                          const isCompleted = activePlanData.progress.some(
                            (p) => p.task_index === index
                          );
                          return (
                            <div
                              key={index}
                              className={`flex items-center gap-2 text-sm ${
                                isCompleted ? "text-muted-foreground line-through" : ""
                              }`}
                            >
                              <CheckCircle2
                                className={`w-4 h-4 ${
                                  isCompleted ? "text-green-500" : "text-muted-foreground"
                                }`}
                              />
                              <span>{task.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => navigate(`/mental/plans/${activePlan.id}`)}
                    >
                      Continue Plan
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setConfirmQuit(activePlan.id)}
                    >
                      Quit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <Calendar className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No active plan</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Browse plans to start your wellness journey
                  </p>
                </CardContent>
              </Card>
            )}

            {completedPlans.length > 0 && (
              <div className="pt-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  Completed Plans
                </h3>
                {completedPlans.map((up) => (
                  <Card key={up.id} className="mb-2">
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span>{getCategoryIcon(up.plan.category)}</span>
                          <span className="font-medium">{up.plan.title}</span>
                        </div>
                        <Badge variant="secondary">Completed</Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Browse Plans */}
          <TabsContent value="browse" className="mt-4 space-y-4">
            {plans?.map((plan) => {
              const isActive = activePlan?.plan_id === plan.id;
              const isCompleted = completedPlans.some((up) => up.plan_id === plan.id);

              return (
                <Card
                  key={plan.id}
                  className={`cursor-pointer hover:bg-muted/50 transition-colors ${
                    isActive ? "border-primary/50" : ""
                  }`}
                >
                  <CardContent className="py-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xl">{getCategoryIcon(plan.category)}</span>
                          <span className="font-medium">{plan.title}</span>
                          {isActive && <Badge>Active</Badge>}
                          {isCompleted && (
                            <Badge variant="secondary">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Done
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {plan.description}
                        </p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getDifficultyColor(plan.difficulty)}>
                            {plan.difficulty || "All levels"}
                          </Badge>
                          <Badge variant="secondary" className="gap-1">
                            <Clock className="w-3 h-3" />
                            {plan.duration_days} days
                          </Badge>
                        </div>
                      </div>
                      {!isActive && !isCompleted && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (activePlan) {
                              setConfirmStart(plan.id);
                            } else {
                              handleStart(plan.id);
                            }
                          }}
                          disabled={startPlan.isPending}
                        >
                          Start
                        </Button>
                      )}
                      {isActive && <ChevronRight className="w-5 h-5 text-muted-foreground" />}
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {(!plans || plans.length === 0) && (
              <Card>
                <CardContent className="py-8 text-center">
                  <Sparkles className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-muted-foreground">No plans available yet</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Quit Confirmation */}
      <AlertDialog open={!!confirmQuit} onOpenChange={() => setConfirmQuit(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Quit this plan?</AlertDialogTitle>
            <AlertDialogDescription>
              Your progress will be saved, but you'll need to restart if you want to continue later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmQuit) quitPlan.mutate(confirmQuit);
                setConfirmQuit(null);
              }}
            >
              Quit Plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Start Confirmation (when already has active) */}
      <AlertDialog open={!!confirmStart} onOpenChange={() => setConfirmStart(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to this plan?</AlertDialogTitle>
            <AlertDialogDescription>
              You already have an active plan. Starting a new one will pause your current plan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => confirmStart && handleStart(confirmStart)}>
              Start New Plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default WellnessPlans;
