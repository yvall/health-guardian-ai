import { AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface DrugInteractionAlertProps {
  level: "mild" | "moderate" | "severe";
  drug1: string;
  drug2: string;
  description: string;
  onDismiss?: () => void;
  onLearnMore?: () => void;
}

export function DrugInteractionAlert({
  level,
  drug1,
  drug2,
  description,
  onDismiss,
  onLearnMore,
}: DrugInteractionAlertProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const styles = {
    mild: {
      bg: "bg-warning/10",
      border: "border-warning/30",
      icon: "text-warning",
      title: "Mild Interaction",
      emoji: "⚠️",
    },
    moderate: {
      bg: "bg-warning/15",
      border: "border-warning/40",
      icon: "text-warning",
      title: "Moderate Interaction",
      emoji: "⚠️⚠️",
    },
    severe: {
      bg: "bg-destructive/10",
      border: "border-destructive/30",
      icon: "text-destructive",
      title: "Severe Interaction",
      emoji: "🔥",
    },
  };

  const style = styles[level];

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-all",
        style.bg,
        style.border
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0",
              level === "severe" ? "bg-destructive/20" : "bg-warning/20"
            )}
          >
            <AlertTriangle className={cn("w-5 h-5", style.icon)} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-lg">{style.emoji}</span>
              <h4 className="font-semibold text-foreground">{style.title}</h4>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              <span className="font-medium text-foreground">{drug1}</span> and{" "}
              <span className="font-medium text-foreground">{drug2}</span>
            </p>
            
            {isExpanded && (
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                {description}
              </p>
            )}
            
            <div className="flex items-center gap-2 mt-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="h-8 text-xs"
              >
                <Info className="w-3 h-3 mr-1" />
                {isExpanded ? "Show Less" : "Learn More"}
              </Button>
              {onLearnMore && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLearnMore}
                  className="h-8 text-xs text-primary"
                >
                  Ask AI
                </Button>
              )}
            </div>
          </div>
        </div>
        
        {onDismiss && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onDismiss}
            className="w-8 h-8 rounded-full flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
