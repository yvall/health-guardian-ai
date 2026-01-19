import { useState, useEffect, useCallback } from 'react';
import { X, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMoodPrediction, useMoodPredictionsEnabled } from '@/hooks/useMoodInsights';

const moodEmojis: Record<string, string> = {
  great: '😊', good: '🙂', okay: '😐', low: '😔', sad: '😢',
  happy: '😊', calm: '😌', anxious: '😰', stressed: '😣',
};

const DISMISSED_KEY = 'mood_prediction_dismissed';

// Get today's date key for session-based dismissal (resets daily)
const getTodayKey = () => new Date().toISOString().split('T')[0];

export function MoodPredictionBanner() {
  const { data: prediction } = useMoodPrediction();
  const { data: enabled } = useMoodPredictionsEnabled();
  const [dismissed, setDismissed] = useState(false);

  // Check if the current prediction was dismissed today
  const checkDismissed = useCallback(() => {
    if (!prediction?.id) return false;
    
    try {
      const stored = sessionStorage.getItem(DISMISSED_KEY);
      if (!stored) return false;
      
      const { predictionId, date } = JSON.parse(stored);
      // Only consider dismissed if it's the same prediction AND same day
      return predictionId === prediction.id && date === getTodayKey();
    } catch {
      return false;
    }
  }, [prediction?.id]);

  // Initialize dismissed state from sessionStorage
  useEffect(() => {
    setDismissed(checkDismissed());
  }, [checkDismissed]);

  // Handle dismissal - persist to sessionStorage
  const handleDismiss = () => {
    if (prediction?.id) {
      try {
        sessionStorage.setItem(DISMISSED_KEY, JSON.stringify({
          predictionId: prediction.id,
          date: getTodayKey(),
        }));
      } catch {
        // Ignore storage errors
      }
    }
    setDismissed(true);
  };

  if (!prediction || !enabled || dismissed) return null;

  const emoji = moodEmojis[prediction.content.toLowerCase()] || '🔮';
  const confidence = Math.round((prediction.confidence || 0.7) * 100);

  return (
    <div className="mx-4 mb-4 p-4 rounded-xl bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-xl flex-shrink-0">
          {emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-medium text-sm">AI Mood Prediction</span>
            <span className="text-xs text-muted-foreground">({confidence}% confidence)</span>
          </div>
          <p className="text-sm text-foreground">
            Based on your patterns, you might feel <strong className="capitalize">{prediction.content}</strong> tomorrow.
          </p>
          {prediction.metadata?.reasoning && (
            <p className="text-xs text-muted-foreground mt-1">
              {prediction.metadata.reasoning}
            </p>
          )}
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={handleDismiss}>
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
