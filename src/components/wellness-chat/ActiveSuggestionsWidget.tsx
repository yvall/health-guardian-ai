import { useState } from "react";
import { ChevronRight, CheckCircle, XCircle, Sparkles, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useActiveSuggestions, useCompleteSuggestion, useDeclineSuggestion, WellnessSuggestion } from "@/hooks/useWellnessSuggestions";
import { SuggestionFeedbackDialog } from "./SuggestionFeedbackDialog";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

export function ActiveSuggestionsWidget() {
  const navigate = useNavigate();
  const { data: activeSuggestions = [], isLoading } = useActiveSuggestions();
  const completeSuggestion = useCompleteSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<string | null>(null);

  if (isLoading) {
    return null;
  }

  const handleComplete = (suggestionId: string) => {
    setSelectedSuggestionId(suggestionId);
    setFeedbackDialogOpen(true);
  };

  const handleFeedbackSubmit = async (rating: number, comment?: string) => {
    if (!selectedSuggestionId) return;
    
    try {
      await completeSuggestion.mutateAsync({
        suggestionId: selectedSuggestionId,
        rating,
        feedbackComment: comment,
      });
      toast.success("Great job completing this suggestion!");
      setFeedbackDialogOpen(false);
      setSelectedSuggestionId(null);
    } catch (error) {
      toast.error("Failed to complete suggestion");
    }
  };

  const handleSkip = async (suggestionId: string) => {
    try {
      await declineSuggestion.mutateAsync({ suggestionId, reason: "Skipped" });
      toast.success("Suggestion skipped");
    } catch (error) {
      toast.error("Failed to skip suggestion");
    }
  };

  // Show max 3 active suggestions in the widget
  const displayedSuggestions = activeSuggestions.slice(0, 3);

  return (
    <>
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Active Suggestions
            </CardTitle>
            {activeSuggestions.length > 3 && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs h-7 px-2"
                onClick={() => navigate("/mental/progress")}
              >
                View all ({activeSuggestions.length})
                <ChevronRight className="w-3 h-3 ml-1" />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          {activeSuggestions.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">
                Speak to AI Wellness Assistant to get a new suggestion
              </p>
              <Button
                size="sm"
                variant="default"
                onClick={() => navigate("/mental/chat")}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Get Suggestion
              </Button>
            </div>
          ) : (
            displayedSuggestions.map((suggestion) => (
              <SuggestionItem
                key={suggestion.id}
                suggestion={suggestion}
                onComplete={() => handleComplete(suggestion.id)}
                onSkip={() => handleSkip(suggestion.id)}
                isCompleting={completeSuggestion.isPending && selectedSuggestionId === suggestion.id}
                isSkipping={declineSuggestion.isPending}
              />
            ))
          )}
        </CardContent>
      </Card>

      <SuggestionFeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
        onSubmit={handleFeedbackSubmit}
      />
    </>
  );
}

function SuggestionItem({ 
  suggestion, 
  onComplete, 
  onSkip,
  isCompleting,
  isSkipping,
}: { 
  suggestion: WellnessSuggestion;
  onComplete: () => void;
  onSkip: () => void;
  isCompleting: boolean;
  isSkipping: boolean;
}) {
  const acceptedDate = suggestion.accepted_at 
    ? format(new Date(suggestion.accepted_at), "MMM d")
    : null;

  return (
    <div className="bg-muted/30 rounded-lg p-3">
      <p className="text-sm text-foreground line-clamp-2 mb-2">
        {suggestion.suggestion_text}
      </p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          {acceptedDate && <span>Since {acceptedDate}</span>}
        </div>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-xs"
            onClick={onSkip}
            disabled={isSkipping}
          >
            <XCircle className="w-3 h-3 mr-1" />
            Skip
          </Button>
          <Button
            size="sm"
            variant="default"
            className="h-7 px-2 text-xs"
            onClick={onComplete}
            disabled={isCompleting}
          >
            <CheckCircle className="w-3 h-3 mr-1" />
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
