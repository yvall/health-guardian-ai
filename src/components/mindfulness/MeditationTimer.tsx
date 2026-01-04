import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, RotateCcw, Timer, Bell } from "lucide-react";
import { cn } from "@/lib/utils";

const DURATION_OPTIONS = [
  { label: "1 min", seconds: 60 },
  { label: "3 min", seconds: 180 },
  { label: "5 min", seconds: 300 },
  { label: "10 min", seconds: 600 },
  { label: "15 min", seconds: 900 },
  { label: "20 min", seconds: 1200 },
];

export function MeditationTimer() {
  const [selectedDuration, setSelectedDuration] = useState(300);
  const [timeLeft, setTimeLeft] = useState(300);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const bellRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setIsComplete(true);
          // Play a gentle chime (browser notification sound)
          try {
            bellRef.current?.play();
          } catch (e) {
            // Audio may not play without user interaction
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const reset = () => {
    setIsRunning(false);
    setTimeLeft(selectedDuration);
    setIsComplete(false);
  };

  const changeDuration = (seconds: number) => {
    if (!isRunning) {
      setSelectedDuration(seconds);
      setTimeLeft(seconds);
      setIsComplete(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = ((selectedDuration - timeLeft) / selectedDuration) * 100;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Timer className="w-5 h-5 text-purple-500" />
          Meditation Timer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Duration Selection */}
        <div className="flex flex-wrap gap-2">
          {DURATION_OPTIONS.map((opt) => (
            <Badge
              key={opt.seconds}
              variant={selectedDuration === opt.seconds ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => changeDuration(opt.seconds)}
            >
              {opt.label}
            </Badge>
          ))}
        </div>

        {/* Timer Display */}
        <div className="flex flex-col items-center py-6">
          <div className="relative w-40 h-40">
            {/* Progress ring */}
            <svg className="w-40 h-40 -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-muted/30"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 70}
                strokeDashoffset={2 * Math.PI * 70 * (1 - progress / 100)}
                strokeLinecap="round"
                className={cn(
                  "transition-all duration-1000",
                  isComplete ? "text-green-500" : "text-purple-500"
                )}
              />
            </svg>
            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {isComplete ? (
                <>
                  <Bell className="w-8 h-8 text-green-500 mb-1" />
                  <span className="text-sm font-medium text-green-600">Complete!</span>
                </>
              ) : (
                <>
                  <span className="text-3xl font-bold">{formatTime(timeLeft)}</span>
                  <span className="text-xs text-muted-foreground mt-1">
                    {isRunning ? "Meditating..." : "Ready"}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="bg-muted/50 rounded-lg p-3">
          <p className="text-xs text-muted-foreground text-center">
            Find a comfortable position, close your eyes, and focus on your breath.
          </p>
        </div>

        {/* Controls */}
        <div className="flex justify-center gap-3">
          <Button
            variant={isRunning ? "outline" : "default"}
            onClick={() => {
              if (isComplete) reset();
              else setIsRunning(!isRunning);
            }}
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
          {(isRunning || timeLeft !== selectedDuration) && (
            <Button variant="ghost" onClick={reset}>
              <RotateCcw className="w-4 h-4 mr-2" /> Reset
            </Button>
          )}
        </div>

        {/* Hidden audio element for completion sound */}
        <audio ref={bellRef} preload="none">
          <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleY1ZBoCHq3xPwKC2gpN0aHFwZlE4Lzc4PEVPVltaWVhaWVRPSkQ8" type="audio/wav" />
        </audio>
      </CardContent>
    </Card>
  );
}
