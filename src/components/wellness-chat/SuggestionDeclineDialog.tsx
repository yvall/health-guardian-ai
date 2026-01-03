import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface SuggestionDeclineDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason?: string) => void;
}

const quickReasons = [
  "Not the right time",
  "Doesn't fit my situation",
  "Too challenging right now",
  "Already doing something similar",
];

export function SuggestionDeclineDialog({
  open,
  onOpenChange,
  onConfirm,
}: SuggestionDeclineDialogProps) {
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [customReason, setCustomReason] = useState("");

  const handleConfirm = () => {
    const reason = customReason.trim() || selectedReason || undefined;
    onConfirm(reason);
    setSelectedReason(null);
    setCustomReason("");
  };

  const handleSkip = () => {
    onConfirm();
    setSelectedReason(null);
    setCustomReason("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Why not this suggestion?</DialogTitle>
          <DialogDescription>
            Your feedback helps us make better recommendations. This is optional.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex flex-wrap gap-2">
            {quickReasons.map((reason) => (
              <Button
                key={reason}
                variant={selectedReason === reason ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setSelectedReason(selectedReason === reason ? null : reason);
                  if (selectedReason !== reason) setCustomReason("");
                }}
              >
                {reason}
              </Button>
            ))}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="custom-reason">Or tell us more (optional)</Label>
            <Textarea
              id="custom-reason"
              placeholder="Share any thoughts..."
              value={customReason}
              onChange={(e) => {
                setCustomReason(e.target.value);
                if (e.target.value) setSelectedReason(null);
              }}
              className="resize-none"
              rows={2}
            />
          </div>
        </div>
        
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="ghost" onClick={handleSkip} className="w-full sm:w-auto">
            Skip
          </Button>
          <Button onClick={handleConfirm} className="w-full sm:w-auto">
            Submit Feedback
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
