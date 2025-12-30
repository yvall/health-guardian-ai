import { useEffect, useState } from 'react';
import { useMedicationReminders } from '@/hooks/useMedicationReminders';
import { useAuth } from '@/hooks/useAuth';

interface MedicationReminderProviderProps {
  children: React.ReactNode;
}

export function MedicationReminderProvider({ children }: MedicationReminderProviderProps) {
  const { user } = useAuth();
  const { getNotificationState, setupReminders } = useMedicationReminders();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!user || initialized) return;

    const { permission, supported } = getNotificationState();
    
    if (supported && permission === 'granted') {
      setupReminders();
      setInitialized(true);
    }
  }, [user, getNotificationState, setupReminders, initialized]);

  return <>{children}</>;
}
