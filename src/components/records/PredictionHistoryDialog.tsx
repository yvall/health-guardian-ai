import { useState } from "react";
import { History, Loader2, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface PredictionHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recordId: string;
  recordTitle: string;
}

interface PredictionEntry {
  id: string;
  prediction: string;
  created_at: string;
}

export function PredictionHistoryDialog({
  open,
  onOpenChange,
  recordId,
  recordTitle,
}: PredictionHistoryDialogProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: predictions, isLoading } = useQuery({
    queryKey: ["prediction_history", recordId],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("medical_record_predictions")
        .select("id, prediction, created_at")
        .eq("record_id", recordId)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as PredictionEntry[];
    },
    enabled: open && !!user,
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("medical_record_predictions")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prediction_history", recordId] });
      toast.success(t("records.predictionDeleted", "Prediction deleted"));
      setDeleteId(null);
    },
    onError: () => {
      toast.error(t("records.deletePredictionFailed", "Failed to delete prediction"));
    },
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              {t("records.predictionHistory", "Prediction History")}
            </DialogTitle>
          </DialogHeader>

          <div className="text-sm text-muted-foreground mb-4">
            <span className="font-medium text-foreground">{t("records.recordLabel", "Record")}: </span>
            {recordTitle}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : predictions && predictions.length > 0 ? (
            <ScrollArea className="h-[50vh] pr-4">
              <div className="space-y-3">
                {predictions.map((entry, index) => (
                  <Collapsible
                    key={entry.id}
                    open={expandedId === entry.id}
                    onOpenChange={(isOpen) => setExpandedId(isOpen ? entry.id : null)}
                  >
                    <div className="border rounded-lg overflow-hidden">
                      <CollapsibleTrigger asChild>
                        <button className="w-full flex items-center justify-between p-3 hover:bg-muted/50 transition-colors text-left">
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-1 rounded">
                              #{predictions.length - index}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              {formatDate(entry.created_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteId(entry.id);
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                            {expandedId === entry.id ? (
                              <ChevronUp className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            )}
                          </div>
                        </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="p-4 pt-0 border-t bg-muted/20">
                          <div className="prose prose-sm dark:prose-invert max-w-none mt-3">
                            <ReactMarkdown>{entry.prediction}</ReactMarkdown>
                          </div>
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <History className="w-12 h-12 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">
                {t("records.noPredictionHistory", "No prediction history for this record")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {t("records.noPredictionHistoryHint", "Generate and save predictions to build history")}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("records.deletePredictionTitle", "Delete Prediction?")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("records.deletePredictionDescription", "This action cannot be undone. The prediction will be permanently removed from the history.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel", "Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("common.delete", "Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
