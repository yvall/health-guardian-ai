import { Calendar, Clock, MapPin, User, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AppointmentCardProps {
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  location?: string;
  isUpcoming?: boolean;
  onClick?: () => void;
  title?: string;
}

export function AppointmentCard({
  doctorName,
  specialty,
  date,
  time,
  location,
  isUpcoming,
  onClick,
  title,
}: AppointmentCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 rounded-xl border cursor-pointer transition-all group",
        isUpcoming
          ? "bg-primary/5 border-primary/20 hover:border-primary/40"
          : "bg-card border-border/50 hover:shadow-[var(--shadow-soft)]"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
              isUpcoming ? "bg-primary/20" : "bg-secondary"
            )}
          >
            <User className={cn("w-6 h-6", isUpcoming ? "text-primary" : "text-secondary-foreground")} />
          </div>

          <div>
            {title && <p className="text-xs text-primary font-medium mb-0.5">{title}</p>}
            <h3 className="font-semibold text-foreground">{doctorName}</h3>
            <p className="text-sm text-muted-foreground">{specialty}</p>

            <div className="flex items-center gap-4 mt-2">
              <div className="flex items-center gap-1 text-sm">
                <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">{date}</span>
              </div>
              <div className="flex items-center gap-1 text-sm">
                <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">{time}</span>
              </div>
            </div>

            {location && (
              <div className="flex items-center gap-1 mt-1 text-sm">
                <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">{location}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          {isUpcoming && (
            <Badge className="bg-primary/20 text-primary border-0">
              Upcoming
            </Badge>
          )}
          <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
      </div>
    </div>
  );
}
