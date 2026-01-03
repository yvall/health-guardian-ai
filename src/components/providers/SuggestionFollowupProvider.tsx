import { useEffect, useCallback } from 'react';
import { usePendingFollowups, useCompleteFollowup } from '@/hooks/useWellnessSuggestions';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

export function SuggestionFollowupProvider({ children }: { children: React.ReactNode }) {
  const { data: pendingFollowups } = usePendingFollowups();
  const completeFollowup = useCompleteFollowup();
  const navigate = useNavigate();

  const showFollowupNotification = useCallback((followup: {
    id: string;
    wellness_suggestions: { suggestion_text: string; id: string };
  }) => {
    const suggestion = followup.wellness_suggestions;
    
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
          // Mark as completed when dismissed (user saw it)
          completeFollowup.mutate({ followupId: followup.id });
        },
      }
    );
  }, [navigate, completeFollowup]);

  useEffect(() => {
    // Show notifications for pending follow-ups (limit to 1 at a time)
    if (pendingFollowups && pendingFollowups.length > 0) {
      const firstFollowup = pendingFollowups[0];
      if (firstFollowup.wellness_suggestions) {
        // Small delay to not overwhelm on app load
        const timer = setTimeout(() => {
          showFollowupNotification(firstFollowup as {
            id: string;
            wellness_suggestions: { suggestion_text: string; id: string };
          });
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [pendingFollowups, showFollowupNotification]);

  return <>{children}</>;
}
