import { useState, useEffect } from "react";
import { Check, X, Heart, Brain, Users, Moon, Sparkles, Lightbulb } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCreateSuggestion, useAcceptSuggestion, useDeclineSuggestion, useSuggestionHistory } from "@/hooks/useWellnessSuggestions";
import { SuggestionDeclineDialog } from "./SuggestionDeclineDialog";
import { toast } from "sonner";

interface SuggestionCardProps {
  suggestionText: string;
  category: 'mindfulness' | 'activity' | 'social' | 'rest' | 'reflection' | 'other';
  suggestionId?: string;
  conversationId?: string;
}

const categoryConfig = {
  mindfulness: { icon: Brain, color: "text-purple-500", bgColor: "bg-purple-500/10", label: "Mindfulness" },
  activity: { icon: Heart, color: "text-pink-500", bgColor: "bg-pink-500/10", label: "Activity" },
  social: { icon: Users, color: "text-blue-500", bgColor: "bg-blue-500/10", label: "Social" },
  rest: { icon: Moon, color: "text-indigo-500", bgColor: "bg-indigo-500/10", label: "Rest" },
  reflection: { icon: Sparkles, color: "text-amber-500", bgColor: "bg-amber-500/10", label: "Reflection" },
  other: { icon: Lightbulb, color: "text-green-500", bgColor: "bg-green-500/10", label: "Suggestion" },
};

export function SuggestionCard({ 
  suggestionText, 
  category, 
  suggestionId: existingId,
  conversationId,
}: SuggestionCardProps) {
  const [localStatus, setLocalStatus] = useState<'pending' | 'accepted' | 'declined' | null>(null);
  const [suggestionId, setSuggestionId] = useState<string | undefined>(existingId);
  const [showDeclineDialog, setShowDeclineDialog] = useState(false);
  
  const createSuggestion = useCreateSuggestion();
  const acceptSuggestion = useAcceptSuggestion();
  const declineSuggestion = useDeclineSuggestion();
  
  // Query existing suggestions to check if this one already exists
  const { data: existingSuggestions = [] } = useSuggestionHistory();
  
  // Check if this suggestion already exists in the database
  useEffect(() => {
    if (!localStatus) {
      const existing = existingSuggestions.find(s => s.suggestion_text === suggestionText);
      if (existing) {
        setSuggestionId(existing.id);
        if (existing.status === 'accepted' || existing.status === 'completed') {
          setLocalStatus('accepted');
        } else if (existing.status === 'declined') {
          setLocalStatus('declined');
        }
      }
    }
  }, [existingSuggestions, suggestionText, localStatus]);

  const config = categoryConfig[category] || categoryConfig.other;
  const Icon = config.icon;

  // Determine the status to display
  const displayStatus = localStatus || 'pending';

  const handleAccept = async () => {
    try {
      let id = suggestionId;
      
      // Create the suggestion if it doesn't exist yet
      if (!id) {
        const created = await createSuggestion.mutateAsync({
          conversationId,
          suggestionText,
          category,
        });
        id = created.id;
        setSuggestionId(id);
      }
      
      await acceptSuggestion.mutateAsync(id);
      setLocalStatus('accepted');
      toast.success("Suggestion accepted! We'll check in with you later.");
    } catch (error) {
      console.error('Failed to accept suggestion:', error);
      toast.error("Failed to accept suggestion");
    }
  };

  const handleDecline = () => {
    setShowDeclineDialog(true);
  };

  const handleDeclineConfirm = async (reason?: string) => {
    try {
      let id = suggestionId;
      
      // Create the suggestion if it doesn't exist yet
      if (!id) {
        const created = await createSuggestion.mutateAsync({
          conversationId,
          suggestionText,
          category,
        });
        id = created.id;
        setSuggestionId(id);
      }
      
      await declineSuggestion.mutateAsync({ suggestionId: id, reason });
      setLocalStatus('declined');
      setShowDeclineDialog(false);
      toast.success("No problem! We'll keep this in mind for later.");
    } catch (error) {
      console.error('Failed to decline suggestion:', error);
      toast.error("Failed to decline suggestion");
    }
  };

  if (displayStatus !== 'pending') {
    return (
      <Card className={`border-dashed ${displayStatus === 'accepted' ? 'border-green-500/30 bg-green-500/5' : 'border-muted bg-muted/30'}`}>
        <CardContent className="p-3 flex items-center gap-2">
          {displayStatus === 'accepted' ? (
            <>
              <Check className="w-4 h-4 text-green-500" />
              <span className="text-sm text-muted-foreground">Accepted - we'll follow up!</span>
            </>
          ) : (
            <>
              <X className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Noted for later</span>
            </>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardContent className="p-3 space-y-3">
          <div className="flex items-start gap-2">
            <div className={`w-8 h-8 rounded-lg ${config.bgColor} flex items-center justify-center flex-shrink-0`}>
              <Icon className={`w-4 h-4 ${config.color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
              <p className="text-sm text-foreground mt-0.5">{suggestionText}</p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="default"
              className="flex-1 h-8"
              onClick={handleAccept}
              disabled={acceptSuggestion.isPending || createSuggestion.isPending}
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 h-8"
              onClick={handleDecline}
              disabled={declineSuggestion.isPending || createSuggestion.isPending}
            >
              <X className="w-3.5 h-3.5 mr-1" />
              Not Now
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <SuggestionDeclineDialog
        open={showDeclineDialog}
        onOpenChange={setShowDeclineDialog}
        onConfirm={handleDeclineConfirm}
      />
    </>
  );
}
