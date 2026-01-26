import { FileText, Calendar, Tag, MoreVertical, Eye, Download, Share2, Edit2, Trash2, Brain } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RecordListItemProps {
  record: {
    id: string;
    title: string;
    record_type: string;
    category?: string | null;
    record_date?: string | null;
    file_url?: string | null;
  };
  onView: () => void;
  onDownload: () => void;
  onShare: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAiPrediction?: () => void;
}

export function RecordListItem({
  record,
  onView,
  onDownload,
  onShare,
  onEdit,
  onDelete,
  onAiPrediction,
}: RecordListItemProps) {
  const { t } = useTranslation();

  const getTypeColor = (type: string) => {
    switch (type) {
      case "prescription":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "lab_result":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "imaging":
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
      case "report":
        return "bg-orange-500/10 text-orange-500 border-orange-500/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "prescription":
        return t("records.prescription");
      case "lab_result":
        return t("records.labResult");
      case "imaging":
        return t("records.imaging");
      case "report":
        return t("records.report");
      default:
        return t("records.other");
    }
  };

  return (
    <div className="flex items-center justify-between py-3 px-4 hover:bg-muted/50 transition-colors border-b border-border last:border-b-0">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
        
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{record.title}</p>
          <div className="flex items-center gap-2 mt-0.5">
            {record.record_date && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {format(new Date(record.record_date), "MMM d, yyyy")}
              </span>
            )}
            {record.category && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Tag className="w-3 h-3" />
                {record.category}
              </span>
            )}
          </div>
        </div>

        <Badge variant="outline" className={`text-xs ${getTypeColor(record.record_type)}`}>
          {getTypeLabel(record.record_type)}
        </Badge>
     </div>

     <div className="flex items-center gap-1 flex-shrink-0">
       {onAiPrediction && (
         <Button
           variant="ghost"
           size="icon"
           className="h-8 w-8 bg-primary/10 text-primary hover:bg-primary/20"
           onClick={onAiPrediction}
           title={t("records.aiPrediction", "AI Recovery Prediction")}
         >
           <Brain className="w-4 h-4" />
         </Button>
       )}

       <DropdownMenu>
         <DropdownMenuTrigger asChild>
           <Button variant="ghost" size="icon" className="h-8 w-8">
             <MoreVertical className="w-4 h-4" />
           </Button>
         </DropdownMenuTrigger>
         <DropdownMenuContent align="end">
           <DropdownMenuItem onClick={onView}>
            <Eye className="w-4 h-4 mr-2" />
            {t("common.view")}
          </DropdownMenuItem>
          {record.file_url && (
            <DropdownMenuItem onClick={onDownload}>
              <Download className="w-4 h-4 mr-2" />
              {t("common.download")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={onShare}>
            <Share2 className="w-4 h-4 mr-2" />
            {t("common.share")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={onEdit}>
            <Edit2 className="w-4 h-4 mr-2" />
            {t("common.edit")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onDelete} className="text-destructive">
            <Trash2 className="w-4 h-4 mr-2" />
            {t("common.delete")}
          </DropdownMenuItem>
           </DropdownMenuContent>
         </DropdownMenu>
       </div>
    </div>
  );
}
