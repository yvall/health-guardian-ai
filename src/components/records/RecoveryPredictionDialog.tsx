import { useState, useEffect } from "react";
import { Brain, Loader2, AlertTriangle, RefreshCw, Save, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface RecoveryPredictionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recordId: string;
  recordTitle: string;
  existingPrediction?: string | null;
  existingPredictionDate?: string | null;
}

export function RecoveryPredictionDialog({
  open,
  onOpenChange,
  recordId,
  recordTitle,
  existingPrediction,
  existingPredictionDate,
}: RecoveryPredictionDialogProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  // Load existing prediction when dialog opens
  useEffect(() => {
    if (open && existingPrediction) {
      setPrediction(existingPrediction);
      setIsSaved(true);
    }
  }, [open, existingPrediction]);

  const fetchPrediction = async () => {
    setIsLoading(true);
    setError(null);
    setPrediction(null);
    setIsSaved(false);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("predict-recovery", {
        body: { recordId },
      });

      if (fnError) {
        throw fnError;
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setPrediction(data.prediction);
    } catch (err) {
      console.error("Prediction error:", err);
      const errorMessage = err instanceof Error ? err.message : "Failed to generate prediction";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const savePrediction = async () => {
    if (!prediction) return;

    setIsSaving(true);
    try {
      const { error: updateError } = await supabase
        .from("medical_records")
        .update({
          ai_prediction: prediction,
          ai_prediction_generated_at: new Date().toISOString(),
        })
        .eq("id", recordId);

      if (updateError) throw updateError;

      setIsSaved(true);
      toast.success(t("records.predictionSaved", "Prediction saved to record"));
      queryClient.invalidateQueries({ queryKey: ["medical_records"] });
    } catch (err) {
      console.error("Save prediction error:", err);
      toast.error(t("records.savePredictionFailed", "Failed to save prediction"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (newOpen && !prediction && !isLoading && !existingPrediction) {
      fetchPrediction();
    }
    if (!newOpen) {
      // Reset state when closing
      setPrediction(null);
      setError(null);
      setIsSaved(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            {t("records.recoveryPrediction", "AI Recovery Prediction")}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Alert variant="default" className="bg-warning/10 border-warning/30">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <AlertDescription className="text-sm text-muted-foreground">
              {t("records.predictionDisclaimer", "This AI prediction is for educational purposes only and should not replace professional medical advice. Always consult with healthcare professionals.")}
            </AlertDescription>
          </Alert>

          <div className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{t("records.analyzingRecord", "Analyzing")}: </span>
            {recordTitle}
            {existingPredictionDate && isSaved && (
              <span className="ml-2 text-xs">
                ({t("records.savedOn", "Saved on")} {new Date(existingPredictionDate).toLocaleDateString()})
              </span>
            )}
          </div>

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">
                {t("records.generatingPrediction", "Analyzing your health data...")}
              </p>
            </div>
          )}

          {error && !isLoading && (
            <div className="flex flex-col items-center justify-center py-8 gap-4">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" onClick={fetchPrediction} className="gap-2">
                <RefreshCw className="w-4 h-4" />
                {t("common.retry", "Try Again")}
              </Button>
            </div>
          )}

          {prediction && !isLoading && (
            <ScrollArea className="h-[50vh] pr-4">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{prediction}</ReactMarkdown>
              </div>
            </ScrollArea>
          )}

          {prediction && !isLoading && (
            <div className="flex justify-between items-center pt-2 border-t">
              <div className="flex items-center gap-2">
                {isSaved ? (
                  <span className="text-sm text-muted-foreground flex items-center gap-1">
                    <Check className="w-4 h-4 text-primary" />
                    {t("records.predictionSavedStatus", "Saved to record")}
                  </span>
                ) : (
                  <Button
                    variant="default"
                    onClick={savePrediction}
                    disabled={isSaving}
                    className="gap-2"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {t("records.savePrediction", "Save to Record")}
                  </Button>
                )}
              </div>
              <Button variant="outline" onClick={fetchPrediction} className="gap-2">
                <RefreshCw className="w-4 h-4" />
                {t("records.regeneratePrediction", "Regenerate")}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
