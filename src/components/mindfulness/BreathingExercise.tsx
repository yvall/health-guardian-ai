import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, RotateCcw, Wind } from "lucide-react";
import { cn } from "@/lib/utils";

type BreathingPattern = "box" | "478" | "relaxing";

interface BreathingConfig {
  name: string;
  description: string;
  phases: { name: string; duration: number }[];
  cycles: number;
}

const BREATHING_PATTERNS: Record<BreathingPattern, BreathingConfig> = {
  box: {
    name: "Box Breathing",
    description: "Equal parts inhale, hold, exhale, hold. Great for focus and calm.",
    phases: [
      { name: "Inhale", duration: 4 },
      { name: "Hold", duration: 4 },
      { name: "Exhale", duration: 4 },
      { name: "Hold", duration: 4 },
    ],
    cycles: 4,
  },
  "478": {
    name: "4-7-8 Breathing",
    description: "Relaxation technique that helps reduce anxiety and promote sleep.",
    phases: [
      { name: "Inhale", duration: 4 },
      { name: "Hold", duration: 7 },
      { name: "Exhale", duration: 8 },
    ],
    cycles: 4,
  },
  relaxing: {
    name: "Relaxing Breath",
    description: "Simple deep breathing for quick stress relief.",
    phases: [
      { name: "Inhale", duration: 5 },
      { name: "Exhale", duration: 5 },
    ],
    cycles: 6,
  },
};

export function BreathingExercise() {
  const [pattern, setPattern] = useState<BreathingPattern>("box");
  const [isRunning, setIsRunning] = useState(false);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(1);
  const [isComplete, setIsComplete] = useState(false);

  const config = BREATHING_PATTERNS[pattern];

  const reset = useCallback(() => {
    setIsRunning(false);
    setCurrentPhase(0);
    setTimeLeft(config.phases[0].duration);
    setCurrentCycle(1);
    setIsComplete(false);
  }, [config]);

  useEffect(() => {
    reset();
  }, [pattern, reset]);

  useEffect(() => {
    if (!isRunning || isComplete) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Move to next phase
          const nextPhase = currentPhase + 1;
          if (nextPhase >= config.phases.length) {
            // Completed a cycle
            if (currentCycle >= config.cycles) {
              setIsComplete(true);
              setIsRunning(false);
              return 0;
            }
            setCurrentCycle((c) => c + 1);
            setCurrentPhase(0);
            return config.phases[0].duration;
          }
          setCurrentPhase(nextPhase);
          return config.phases[nextPhase].duration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, currentPhase, currentCycle, config, isComplete]);

  const start = () => {
    if (isComplete) reset();
    setTimeLeft(config.phases[currentPhase].duration);
    setIsRunning(true);
  };

  const currentPhaseName = config.phases[currentPhase]?.name || "";
  const isInhale = currentPhaseName === "Inhale";
  const isExhale = currentPhaseName === "Exhale";
  const isHold = currentPhaseName === "Hold";

  // Calculate scale for animation
  const maxDuration = Math.max(...config.phases.map((p) => p.duration));
  const phaseDuration = config.phases[currentPhase]?.duration || 4;
  const progress = isRunning ? (phaseDuration - timeLeft) / phaseDuration : 0;
  
  let scale = 1;
  if (isRunning) {
    if (isInhale) scale = 1 + progress * 0.5;
    else if (isExhale) scale = 1.5 - progress * 0.5;
    else if (isHold) scale = isRunning && currentPhase > 0 && config.phases[currentPhase - 1]?.name === "Inhale" ? 1.5 : 1;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Wind className="w-5 h-5 text-green-500" />
            Breathing Exercises
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Pattern Selection */}
        <div className="flex flex-wrap gap-2">
          {(Object.keys(BREATHING_PATTERNS) as BreathingPattern[]).map((p) => (
            <Badge
              key={p}
              variant={pattern === p ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => !isRunning && setPattern(p)}
            >
              {BREATHING_PATTERNS[p].name}
            </Badge>
          ))}
        </div>

        <p className="text-sm text-muted-foreground">{config.description}</p>

        {/* Animated Circle */}
        <div className="flex flex-col items-center py-6">
          <div className="relative w-40 h-40 flex items-center justify-center">
            {/* Outer ring */}
            <div
              className={cn(
                "absolute inset-0 rounded-full border-4 transition-all duration-1000",
                isRunning ? "border-primary" : "border-muted",
                isComplete && "border-green-500"
              )}
              style={{
                transform: `scale(${scale})`,
                transition: "transform 1s linear",
              }}
            />
            {/* Inner circle */}
            <div
              className={cn(
                "w-28 h-28 rounded-full flex flex-col items-center justify-center transition-all duration-1000",
                isRunning ? "bg-primary/20" : "bg-muted/50",
                isComplete && "bg-green-500/20"
              )}
              style={{
                transform: `scale(${scale})`,
                transition: "transform 1s linear",
              }}
            >
              {isComplete ? (
                <span className="text-lg font-semibold text-green-600">Complete!</span>
              ) : isRunning ? (
                <>
                  <span className="text-2xl font-bold">{timeLeft}</span>
                  <span className="text-sm font-medium text-muted-foreground">
                    {currentPhaseName}
                  </span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">Ready</span>
              )}
            </div>
          </div>

          {/* Cycle indicator */}
          {isRunning && (
            <p className="mt-4 text-sm text-muted-foreground">
              Cycle {currentCycle} of {config.cycles}
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-3">
          <Button
            variant={isRunning ? "outline" : "default"}
            onClick={() => (isRunning ? setIsRunning(false) : start())}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4 mr-2" /> Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" /> {isComplete ? "Restart" : "Start"}
              </>
            )}
          </Button>
          {(isRunning || currentPhase > 0 || isComplete) && (
            <Button variant="ghost" onClick={reset}>
              <RotateCcw className="w-4 h-4 mr-2" /> Reset
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
