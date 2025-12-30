import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface HealthMetricCardProps {
  icon: ReactNode;
  label: string;
  value: string;
  unit: string;
  trend?: "up" | "down" | "stable";
  trendValue?: string;
  status?: "normal" | "warning" | "danger";
}

export function HealthMetricCard({
  icon,
  label,
  value,
  unit,
  trend,
  trendValue,
  status = "normal",
}: HealthMetricCardProps) {
  const statusColors = {
    normal: "text-success",
    warning: "text-warning",
    danger: "text-destructive",
  };

  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;

  return (
    <div className="health-metric">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
        {icon}
      </div>
      
      <span className="text-xs text-muted-foreground uppercase tracking-wide">{label}</span>
      
      <div className="flex items-baseline gap-1 mt-1">
        <span className={cn("text-2xl font-bold", statusColors[status])}>{value}</span>
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>

      {trend && trendValue && (
        <div className="flex items-center gap-1 mt-2">
          <TrendIcon className={cn("w-3 h-3", trend === "up" ? "text-success" : trend === "down" ? "text-destructive" : "text-muted-foreground")} />
          <span className="text-xs text-muted-foreground">{trendValue}</span>
        </div>
      )}
    </div>
  );
}
