import { useEffect, useRef, useCallback } from 'react';
import { useMoodPrediction, useMoodPredictionsEnabled } from './useMoodInsights';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

const moodEmojis: Record<string, string> = {
  great: '😊', good: '🙂', okay: '😐', low: '😔', sad: '😢',
  happy: '😊', calm: '😌', anxious: '😰', stressed: '😣',
};

export function usePredictionNotifications() {
  const { user } = useAuth();
  const { data: prediction } = useMoodPrediction();
  const { data: enabled } = useMoodPredictionsEnabled();
  const lastNotifiedId = useRef<string | null>(null);

  const getNotificationState = useCallback(() => {
    const supported = 'Notification' in window;
    const permission = supported ? Notification.permission : 'denied';
    return { supported, permission };
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const { supported } = getNotificationState();
    
    if (!supported) {
      toast.error("Notifications are not supported in this browser");
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        toast.success("Mood prediction notifications enabled!");
        return true;
      } else {
        toast.error("Please enable notifications to receive mood predictions");
        return false;
      }
    } catch {
      toast.error("Failed to request notification permission");
      return false;
    }
  }, [getNotificationState]);

  const showPredictionNotification = useCallback((mood: string, reasoning?: string) => {
    const { permission } = getNotificationState();
    
    if (permission !== 'granted') return;

    const emoji = moodEmojis[mood.toLowerCase()] || '🔮';
    
    const notification = new Notification("🔮 AI Mood Prediction", {
      body: `Based on your patterns, you might feel ${mood} tomorrow. ${reasoning || ''}`.trim(),
      icon: '/favicon.ico',
      tag: 'mood-prediction',
    });

    notification.onclick = () => {
      window.focus();
      window.location.href = '/mental';
      notification.close();
    };

    // Also show in-app toast
    toast.info(`${emoji} You might feel ${mood} tomorrow`, {
      description: reasoning || 'Based on your journal and mood patterns',
      duration: 8000,
    });
  }, [getNotificationState]);

  // Watch for new predictions and show notification
  useEffect(() => {
    if (!user || !enabled || !prediction) return;
    
    // Only notify if this is a new prediction we haven't shown yet
    if (prediction.id && prediction.id !== lastNotifiedId.current) {
      lastNotifiedId.current = prediction.id;
      
      // Small delay to avoid notification on initial load
      const timer = setTimeout(() => {
        showPredictionNotification(
          prediction.content,
          prediction.metadata?.reasoning as string
        );
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [user, enabled, prediction, showPredictionNotification]);

  return {
    requestPermission,
    getNotificationState,
  };
}
