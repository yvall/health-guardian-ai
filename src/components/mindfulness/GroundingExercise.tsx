import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Anchor, Eye, Ear, Hand, Sparkles, ChevronRight, Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogMindfulnessSession } from "@/hooks/useMindfulnessSessions";
import { toast } from "sonner";

interface GroundingStep {
  count: number;
  sense: string;
  icon: React.ReactNode;
  prompt: string;
  color: string;
}

const GROUNDING_STEPS: GroundingStep[] = [
  { count: 5, sense: "See", icon: <Eye className="w-4 h-4" />, prompt: "things you can see", color: "text-blue-500" },
  { count: 4, sense: "Touch", icon: <Hand className="w-4 h-4" />, prompt: "things you can touch", color: "text-green-500" },
  { count: 3, sense: "Hear", icon: <Ear className="w-4 h-4" />, prompt: "things you can hear", color: "text-yellow-500" },
  { count: 2, sense: "Smell", icon: <Sparkles className="w-4 h-4" />, prompt: "things you can smell", color: "text-purple-500" },
  { count: 1, sense: "Taste", icon: <Sparkles className="w-4 h-4" />, prompt: "thing you can taste", color: "text-pink-500" },
];

export function GroundingExercise() {
  const [currentStep, setCurrentStep] = useState(0);
  const [inputs, setInputs] = useState<string[][]>(GROUNDING_STEPS.map((s) => Array(s.count).fill("")));
  const [isStarted, setIsStarted] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const startTimeRef = useRef<number | null>(null);

  const logSession = useLogMindfulnessSession();

  const step = GROUNDING_STEPS[currentStep];
  const currentInputs = inputs[currentStep] || [];
  const filledCount = currentInputs.filter((i) => i.trim()).length;
  const canProceed = filledCount >= step.count;

  const handleInputChange = (index: number, value: string) => {
    const newInputs = [...inputs];
    newInputs[currentStep] = [...currentInputs];
    newInputs[currentStep][index] = value;
    setInputs(newInputs);
  };

  const nextStep = () => {
    if (currentStep < GROUNDING_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsComplete(true);
      
      // Log the completed session
      const actualDuration = startTimeRef.current 
        ? Math.floor((Date.now() - startTimeRef.current) / 1000)
        : 120; // Default estimate of 2 minutes
      
      logSession.mutate({
        sessionType: 'grounding',
        durationSeconds: actualDuration,
        notes: '5-4-3-2-1 Grounding Exercise',
      }, {
        onSuccess: () => {
          toast.success("Grounding session logged!");
        }
      });
    }
  };

  const reset = () => {
    setCurrentStep(0);
    setInputs(GROUNDING_STEPS.map((s) => Array(s.count).fill("")));
    setIsStarted(false);
    setIsComplete(false);
    startTimeRef.current = null;
  };

  const handleStart = () => {
    startTimeRef.current = Date.now();
    setIsStarted(true);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Anchor className="w-5 h-5 text-teal-500" />
          5-4-3-2-1 Grounding
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isStarted ? (
          <>
            <p className="text-sm text-muted-foreground">
              This technique helps you stay grounded when feeling anxious or overwhelmed by
              focusing on your five senses.
            </p>
            <div className="flex flex-wrap gap-2">
              {GROUNDING_STEPS.map((s, i) => (
                <Badge key={i} variant="outline" className={s.color}>
                  {s.count} {s.sense}
                </Badge>
              ))}
            </div>
            <Button className="w-full" onClick={handleStart}>
              Start Exercise
            </Button>
          </>
        ) : isComplete ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
              <Check className="w-8 h-8 text-green-500" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Great job!</h3>
              <p className="text-sm text-muted-foreground mt-1">
                You've completed the grounding exercise. How do you feel now?
              </p>
            </div>
            <Button variant="outline" onClick={reset} disabled={logSession.isPending}>
              <RotateCcw className="w-4 h-4 mr-2" /> Do Again
            </Button>
          </div>
        ) : (
          <>
            {/* Progress */}
            <div className="flex gap-1">
              {GROUNDING_STEPS.map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors",
                    i < currentStep
                      ? "bg-primary"
                      : i === currentStep
                      ? "bg-primary/50"
                      : "bg-muted"
                  )}
                />
              ))}
            </div>

            {/* Current Step */}
            <div className="py-4">
              <div className="flex items-center gap-2 mb-3">
                <div className={cn("p-2 rounded-full bg-muted", step.color)}>
                  {step.icon}
                </div>
                <div>
                  <p className="font-medium">
                    Name {step.count} {step.prompt}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Step {currentStep + 1} of {GROUNDING_STEPS.length}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {Array.from({ length: step.count }).map((_, i) => (
                  <Input
                    key={i}
                    placeholder={`${i + 1}. I ${step.sense.toLowerCase()}...`}
                    value={currentInputs[i] || ""}
                    onChange={(e) => handleInputChange(i, e.target.value)}
                  />
                ))}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex gap-2">
              {currentStep > 0 && (
                <Button variant="outline" onClick={() => setCurrentStep(currentStep - 1)}>
                  Back
                </Button>
              )}
              <Button className="flex-1" onClick={nextStep} disabled={!canProceed || logSession.isPending}>
                {currentStep === GROUNDING_STEPS.length - 1 ? "Complete" : "Next"}
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
