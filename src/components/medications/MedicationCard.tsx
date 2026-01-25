import { Pill, Clock, AlertTriangle, ChevronRight, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface MedicationCardProps {
  name: string;
  dosage: string;
  frequency: string;
  nextDose?: string;
  hasInteraction?: boolean;
  interactionLevel?: "mild" | "moderate" | "severe";
  linkedRecordTitle?: string | null;
  onLinkedRecordClick?: () => void;
  onClick?: () => void;
}

export function MedicationCard({
  name,
  dosage,
  frequency,
  nextDose,
  hasInteraction,
  interactionLevel = "mild",
  linkedRecordTitle,
  onLinkedRecordClick,
  onClick,
}: MedicationCardProps) {
  const interactionStyles = {
    mild: "bg-warning/10 text-warning border-warning/20",
    moderate: "bg-warning/20 text-warning border-warning/30",
    severe: "bg-destructive/10 text-destructive border-destructive/20",
  };

  const interactionIcons = {
    mild: "⚠️",
    moderate: "⚠️⚠️",
    severe: "🔥",
  };

  const handleLinkedRecordClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onLinkedRecordClick?.();
  };

  return (
    <div
      onClick={onClick}
      className="medication-item cursor-pointer group"
    >
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Pill className="w-6 h-6 text-primary" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-foreground truncate">{name}</h3>
          {hasInteraction && (
            <Badge
              variant="outline"
              className={cn("text-xs px-2 py-0.5", interactionStyles[interactionLevel])}
            >
              <AlertTriangle className="w-3 h-3 mr-1" />
              {interactionIcons[interactionLevel]}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{dosage} • {frequency}</p>
        {linkedRecordTitle && (
          <button
            onClick={handleLinkedRecordClick}
            className="flex items-center gap-1 mt-1 text-xs text-primary hover:underline"
          >
            <FileText className="w-3 h-3" />
            <span className="truncate">{linkedRecordTitle}</span>
          </button>
        )}
        {nextDose && (
          <div className="flex items-center gap-1 mt-1 text-xs text-primary">
            <Clock className="w-3 h-3" />
            <span>Next: {nextDose}</span>
          </div>
        )}
      </div>

      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
    </div>
  );
}
