import { FileText, Image, Calendar, ChevronRight, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface RecordCardProps {
  title: string;
  type: "blood_test" | "mri" | "prescription" | "xray" | "report";
  date: string;
  category?: string;
  hasFile?: boolean;
  onClick?: () => void;
}

const typeIcons = {
  blood_test: FileText,
  mri: Image,
  prescription: FileText,
  xray: Image,
  report: FileText,
};

const typeColors = {
  blood_test: "bg-destructive/10 text-destructive",
  mri: "bg-primary/10 text-primary",
  prescription: "bg-success/10 text-success",
  xray: "bg-warning/10 text-warning",
  report: "bg-muted text-muted-foreground",
};

export function RecordCard({
  title,
  type,
  date,
  category,
  hasFile,
  onClick,
}: RecordCardProps) {
  const Icon = typeIcons[type];

  return (
    <div
      onClick={onClick}
      className="flex items-center gap-3 p-4 bg-card rounded-xl border border-border/50 cursor-pointer hover:shadow-[var(--shadow-soft)] transition-all group"
    >
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 relative ${typeColors[type]}`}
      >
        <Icon className="w-6 h-6" />
        {hasFile && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
            <Paperclip className="w-2.5 h-2.5 text-primary-foreground" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-foreground line-clamp-2">{title}</h3>
        <div className="flex items-center gap-2 mt-1">
          <Calendar className="w-3 h-3 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{date}</span>
          {category && (
            <Badge variant="secondary" className="text-xs">
              {category}
            </Badge>
          )}
        </div>
      </div>

      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
    </div>
  );
}
