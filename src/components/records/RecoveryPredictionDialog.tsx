import { useState, useEffect } from "react";
import { Brain, Loader2, AlertTriangle, RefreshCw, Save, Check, Pill, AlertCircle, History, Activity } from "lucide-react";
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
import { useAuth } from "@/hooks/useAuth";

interface RecoveryPredictionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recordId: string;
  recordTitle: string;
  existingPrediction?: string | null;
  existingPredictionDate?: string | null;
  onOpenHistory?: () => void;
}

interface DataSummary {
  medicationsCount: number;
  allergiesCount: number;
  healthMetricsCount: number;
  isLoading: boolean;
}

export function RecoveryPredictionDialog({
  open,
  onOpenChange,
  recordId,
  recordTitle,
  existingPrediction,
  existingPredictionDate,
  onOpenHistory,
}: RecoveryPredictionDialogProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [dataSummary, setDataSummary] = useState<DataSummary>({
    medicationsCount: 0,
    allergiesCount: 0,
    healthMetricsCount: 0,
    isLoading: true,
  });

  // Fetch data summary when dialog opens
  useEffect(() => {
    if (open && user) {
      const fetchDataSummary = async () => {
        setDataSummary(prev => ({ ...prev, isLoading: true }));
        
        const [medicationsRes, allergiesRes, metricsRes] = await Promise.all([
          supabase
            .from("medications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id)
            .eq("is_active", true),
          supabase
            .from("allergies")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id),
          supabase
            .from("health_metrics")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id),
        ]);

        setDataSummary({
          medicationsCount: medicationsRes.count || 0,
          allergiesCount: allergiesRes.count || 0,
          healthMetricsCount: metricsRes.count || 0,
          isLoading: false,
        });
      };

      fetchDataSummary();
    }
  }, [open, user]);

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
    if (!prediction || !user) return;

    setIsSaving(true);
    try {
      // Save to medical record
      const { error: updateError } = await supabase
        .from("medical_records")
        .update({
          ai_prediction: prediction,
          ai_prediction_generated_at: new Date().toISOString(),
        })
        .eq("id", recordId);

      if (updateError) throw updateError;

      // Also save to prediction history
      const { error: historyError } = await supabase
        .from("medical_record_predictions")
        .insert({
          record_id: recordId,
          user_id: user.id,
          prediction: prediction,
        });

      if (historyError) {
        console.error("Failed to save to history:", historyError);
        // Don't throw - still consider it a success if main save worked
      }

      setIsSaved(true);
      toast.success(t("records.predictionSaved", "Prediction saved to record"));
      queryClient.invalidateQueries({ queryKey: ["medical_records"] });
      queryClient.invalidateQueries({ queryKey: ["prediction_history", recordId] });
    } catch (err) {
      console.error("Save prediction error:", err);
      toast.error(t("records.savePredictionFailed", "Failed to save prediction"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (!newOpen) {
      // Reset state when closing
      setPrediction(null);
      setError(null);
      setIsSaved(false);
      setDataSummary({ medicationsCount: 0, allergiesCount: 0, healthMetricsCount: 0, isLoading: true });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              {t("records.recoveryPrediction", "AI Recovery Prediction")}
            </div>
            {onOpenHistory && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-muted-foreground"
                onClick={() => {
                  onOpenChange(false);
                  onOpenHistory();
                }}
              >
                <History className="w-4 h-4" />
                {t("records.viewHistory", "History")}
              </Button>
            )}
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

          {/* Data Summary Section */}
          {!prediction && !isLoading && !error && (
            <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
              <h4 className="text-sm font-medium text-foreground">
                {t("records.dataBeingAnalyzed", "Data being analyzed")}
              </h4>
              {dataSummary.isLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t("common.loading", "Loading...")}
                </div>
              ) : (
                <div className="flex flex-wrap gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Pill className="w-4 h-4 text-primary" />
                    <span className="text-muted-foreground">
                      {t("records.activeMedications", "Active medications")}:
                    </span>
                    <span className="font-medium text-foreground">{dataSummary.medicationsCount}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-destructive" />
                    <span className="text-muted-foreground">
                      {t("records.knownAllergies", "Known allergies")}:
                    </span>
                    <span className="font-medium text-foreground">{dataSummary.allergiesCount}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Activity className="w-4 h-4 text-chart-2" />
                    <span className="text-muted-foreground">
                      {t("records.healthMetrics", "Health metrics")}:
                    </span>
                    <span className="font-medium text-foreground">{dataSummary.healthMetricsCount}</span>
                  </div>
                </div>
              )}
              <Button 
                onClick={fetchPrediction} 
                className="w-full mt-2 gap-2"
                disabled={dataSummary.isLoading}
              >
                <Brain className="w-4 h-4" />
                {t("records.generatePrediction", "Generate AI Analysis")}
              </Button>
            </div>
          )}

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
