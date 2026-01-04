import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Zap, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Exercise {
  id: string;
  title: string;
  duration: string;
  steps: string[];
}

const EXERCISES: Exercise[] = [
  {
    id: "cold-water",
    title: "Cold Water Splash",
    duration: "30 sec",
    steps: [
      "Go to a sink with cold water",
      "Splash cold water on your face 3-4 times",
      "Focus on the sensation of the cold",
      "Pat dry and take 3 deep breaths",
    ],
  },
  {
    id: "muscle-release",
    title: "Quick Muscle Release",
    duration: "1 min",
    steps: [
      "Squeeze your fists tightly for 5 seconds",
      "Release and feel the tension leave",
      "Shrug shoulders up to ears, hold 5 seconds",
      "Drop shoulders and let them relax",
    ],
  },
  {
    id: "butterfly-hug",
    title: "Butterfly Hug",
    duration: "1 min",
    steps: [
      "Cross your arms over your chest",
      "Place hands on upper arms",
      "Slowly alternate tapping left and right",
      "Continue for 30 seconds while breathing slowly",
    ],
  },
  {
    id: "counting",
    title: "Backward Counting",
    duration: "30 sec",
    steps: [
      "Close your eyes if comfortable",
      "Count backward from 10 to 1",
      "With each number, exhale slowly",
      "Feel calmer with each count",
    ],
  },
];

export function QuickCalmingExercises() {
  const [activeExercise, setActiveExercise] = useState<string | null>(null);
  const [completedStep, setCompletedStep] = useState(0);

  const exercise = EXERCISES.find((e) => e.id === activeExercise);

  const handleComplete = () => {
    if (exercise && completedStep < exercise.steps.length - 1) {
      setCompletedStep(completedStep + 1);
    } else {
      setActiveExercise(null);
      setCompletedStep(0);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Zap className="w-5 h-5 text-amber-500" />
          Quick Calming Techniques
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!activeExercise ? (
          <div className="grid grid-cols-2 gap-2">
            {EXERCISES.map((ex) => (
              <div
                key={ex.id}
                className="p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors"
                onClick={() => setActiveExercise(ex.id)}
              >
                <div className="flex items-start justify-between mb-1">
                  <Heart className="w-4 h-4 text-pink-500" />
                  <Badge variant="outline" className="text-xs">
                    {ex.duration}
                  </Badge>
                </div>
                <p className="text-sm font-medium">{ex.title}</p>
              </div>
            ))}
          </div>
        ) : exercise ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">{exercise.title}</h4>
                <p className="text-xs text-muted-foreground">
                  Step {completedStep + 1} of {exercise.steps.length}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setActiveExercise(null)}>
                Cancel
              </Button>
            </div>

            <div className="space-y-2">
              {exercise.steps.map((step, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg transition-all",
                    i < completedStep
                      ? "bg-green-500/10 text-muted-foreground"
                      : i === completedStep
                      ? "bg-primary/10 border border-primary/20"
                      : "bg-muted/30 text-muted-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium",
                      i < completedStep
                        ? "bg-green-500 text-white"
                        : i === completedStep
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    )}
                  >
                    {i < completedStep ? <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  <span className={cn("text-sm", i === completedStep && "font-medium")}>
                    {step}
                  </span>
                </div>
              ))}
            </div>

            <Button className="w-full" onClick={handleComplete}>
              {completedStep === exercise.steps.length - 1 ? "Finish" : "Next Step"}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
