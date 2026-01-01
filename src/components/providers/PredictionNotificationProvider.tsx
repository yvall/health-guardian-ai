import { ReactNode, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePredictionNotifications } from '@/hooks/usePredictionNotifications';

interface PredictionNotificationProviderProps {
  children: ReactNode;
}

export function PredictionNotificationProvider({ children }: PredictionNotificationProviderProps) {
  const { user } = useAuth();
  const { getNotificationState } = usePredictionNotifications();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!user || initialized) return;

    const { permission, supported } = getNotificationState();
    
    if (supported && permission === 'granted') {
      // Notifications will be triggered by the hook when predictions change
      setInitialized(true);
    }
  }, [user, getNotificationState, initialized]);

  return <>{children}</>;
}
