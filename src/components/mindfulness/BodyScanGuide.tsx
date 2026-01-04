import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, SkipForward, RotateCcw, User, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface BodyPart {
  name: string;
  instruction: string;
  duration: number;
}

const BODY_PARTS: BodyPart[] = [
  { name: "Feet", instruction: "Notice any sensations in your feet. Feel them against the floor.", duration: 15 },
  { name: "Lower Legs", instruction: "Move your awareness to your calves and shins. Let them relax.", duration: 15 },
  { name: "Upper Legs", instruction: "Feel your thighs and knees. Release any tension you find.", duration: 15 },
  { name: "Hips & Pelvis", instruction: "Bring attention to your hips. Allow them to soften.", duration: 15 },
  { name: "Abdomen", instruction: "Notice your belly rising and falling with each breath.", duration: 15 },
  { name: "Chest", instruction: "Feel your chest expand with each inhale. Let it relax on exhale.", duration: 15 },
  { name: "Hands", instruction: "Become aware of your fingers, palms, and wrists.", duration: 15 },
  { name: "Arms", instruction: "Move attention up through your forearms and upper arms.", duration: 15 },
  { name: "Shoulders", instruction: "Notice your shoulders. Let them drop away from your ears.", duration: 15 },
  { name: "Neck", instruction: "Feel your neck. Release any tightness you're holding.", duration: 15 },
  { name: "Face", instruction: "Relax your jaw, cheeks, eyes, and forehead.", duration: 15 },
  { name: "Head", instruction: "Feel the top of your head. Let your whole body feel connected.", duration: 15 },
];

export function BodyScanGuide() {
  const [isRunning, setIsRunning] = useState(false);
  const [currentPart, setCurrentPart] = useState(0);
  const [timeLeft, setTimeLeft] = useState(BODY_PARTS[0].duration);
  const [isComplete, setIsComplete] = useState(false);

  const part = BODY_PARTS[currentPart];

  useEffect(() => {
    if (!isRunning || isComplete) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (currentPart >= BODY_PARTS.length - 1) {
            setIsComplete(true);
            setIsRunning(false);
            return 0;
          }
          setCurrentPart((p) => p + 1);
          return BODY_PARTS[currentPart + 1].duration;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, currentPart, isComplete]);

  const reset = () => {
    setIsRunning(false);
    setCurrentPart(0);
    setTimeLeft(BODY_PARTS[0].duration);
    setIsComplete(false);
  };

  const skipToNext = () => {
    if (currentPart < BODY_PARTS.length - 1) {
      setCurrentPart(currentPart + 1);
      setTimeLeft(BODY_PARTS[currentPart + 1].duration);
    } else {
      setIsComplete(true);
      setIsRunning(false);
    }
  };

  const start = () => {
    if (isComplete) reset();
    setIsRunning(true);
  };

  const totalDuration = BODY_PARTS.reduce((acc, p) => acc + p.duration, 0);
  const elapsed = BODY_PARTS.slice(0, currentPart).reduce((acc, p) => acc + p.duration, 0) + (part.duration - timeLeft);
  const progress = (elapsed / totalDuration) * 100;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="w-5 h-5 text-blue-500" />
            Body Scan Meditation
          </CardTitle>
          <Badge variant="outline">{Math.round(totalDuration / 60)} min</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isRunning && !isComplete && currentPart === 0 ? (
          <>
            <p className="text-sm text-muted-foreground">
              A guided body scan helps you connect with physical sensations and release
              tension throughout your body.
            </p>
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">
                <strong>Preparation:</strong> Lie down or sit comfortably. Close your eyes
                and take a few deep breaths before beginning.
              </p>
            </div>
            <Button className="w-full" onClick={start}>
              <Play className="w-4 h-4 mr-2" /> Begin Body Scan
            </Button>
          </>
        ) : isComplete ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Body Scan Complete</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Take a moment to notice how your whole body feels now.
              </p>
            </div>
            <Button variant="outline" onClick={reset}>
              <RotateCcw className="w-4 h-4 mr-2" /> Start Again
            </Button>
          </div>
        ) : (
          <>
            {/* Progress bar */}
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-1000"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Current body part */}
            <div className="py-4 text-center">
              <Badge className="mb-3">{part.name}</Badge>
              <p className="text-lg font-medium mb-2">{part.instruction}</p>
              <p className="text-3xl font-bold text-primary">{timeLeft}s</p>
              <p className="text-xs text-muted-foreground mt-2">
                Part {currentPart + 1} of {BODY_PARTS.length}
              </p>
            </div>

            {/* Body part indicators */}
            <div className="flex flex-wrap gap-1 justify-center">
              {BODY_PARTS.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "w-2 h-2 rounded-full transition-colors",
                    i < currentPart
                      ? "bg-primary"
                      : i === currentPart
                      ? "bg-primary/50 animate-pulse"
                      : "bg-muted"
                  )}
                />
              ))}
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-3">
              <Button
                variant="outline"
                onClick={() => setIsRunning(!isRunning)}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" /> Resume
                  </>
                )}
              </Button>
              <Button variant="ghost" onClick={skipToNext}>
                <SkipForward className="w-4 h-4 mr-2" /> Skip
              </Button>
              <Button variant="ghost" onClick={reset}>
                <RotateCcw className="w-4 h-4" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
