import { useState } from "react";
import { Brain, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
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

interface RecoveryPredictionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recordId: string;
  recordTitle: string;
}

export function RecoveryPredictionDialog({
  open,
  onOpenChange,
  recordId,
  recordTitle,
}: RecoveryPredictionDialogProps) {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchPrediction = async () => {
    setIsLoading(true);
    setError(null);
    setPrediction(null);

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

  const handleOpenChange = (newOpen: boolean) => {
    onOpenChange(newOpen);
    if (newOpen && !prediction && !isLoading) {
      fetchPrediction();
    }
    if (!newOpen) {
      // Reset state when closing
      setPrediction(null);
      setError(null);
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
            <div className="flex justify-end pt-2 border-t">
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
