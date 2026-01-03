import { useEffect, useCallback, useRef } from 'react';
import { usePendingFollowups, useCompleteFollowup } from '@/hooks/useWellnessSuggestions';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export function SuggestionFollowupProvider({ children }: { children: React.ReactNode }) {
  const { data: pendingFollowups } = usePendingFollowups();
  const completeFollowup = useCompleteFollowup();
  const navigate = useNavigate();
  const { isSupported, permission, requestPermission, sendNotification } = usePushNotifications();
  const notifiedFollowups = useRef<Set<string>>(new Set());

  // Request notification permission on first load if not yet decided
  useEffect(() => {
    if (isSupported && permission === 'default') {
      // Delay to not interrupt initial app experience
      const timer = setTimeout(() => {
        requestPermission();
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [isSupported, permission, requestPermission]);

  const showFollowupNotification = useCallback((followup: {
    id: string;
    wellness_suggestions: { suggestion_text: string; id: string };
  }) => {
    const suggestion = followup.wellness_suggestions;
    
    // Show in-app toast
    toast(
      `How did it go?`,
      {
        description: suggestion.suggestion_text.slice(0, 80) + (suggestion.suggestion_text.length > 80 ? '...' : ''),
        duration: 10000,
        action: {
          label: 'Review',
          onClick: () => {
            navigate('/mental/chat');
          },
        },
        onDismiss: () => {
          completeFollowup.mutate({ followupId: followup.id });
        },
      }
    );

    // Also send push notification if app is in background
    if (document.hidden && permission === 'granted') {
      sendNotification('Wellness Check-in', {
        body: suggestion.suggestion_text.slice(0, 100) + (suggestion.suggestion_text.length > 100 ? '...' : ''),
        tag: `followup-${followup.id}`,
        requireInteraction: true,
      });
    }
  }, [navigate, completeFollowup, permission, sendNotification]);

  useEffect(() => {
    if (pendingFollowups && pendingFollowups.length > 0) {
      const firstFollowup = pendingFollowups[0];
      
      // Don't notify for the same followup twice in this session
      if (notifiedFollowups.current.has(firstFollowup.id)) return;
      
      if (firstFollowup.wellness_suggestions) {
        const timer = setTimeout(() => {
          notifiedFollowups.current.add(firstFollowup.id);
          showFollowupNotification(firstFollowup as {
            id: string;
            wellness_suggestions: { suggestion_text: string; id: string };
          });
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [pendingFollowups, showFollowupNotification]);

  // Send push notification when app goes to background with pending followups
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && pendingFollowups && pendingFollowups.length > 0 && permission === 'granted') {
        const firstFollowup = pendingFollowups[0];
        if (firstFollowup.wellness_suggestions && !notifiedFollowups.current.has(firstFollowup.id)) {
          sendNotification('Don\'t forget your wellness check-in!', {
            body: 'You have a pending suggestion to review.',
            tag: 'pending-followup-reminder',
          });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [pendingFollowups, permission, sendNotification]);

  return <>{children}</>;
}
