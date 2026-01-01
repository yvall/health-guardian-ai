import { useEffect, useRef, useCallback } from 'react';
import { useActiveMedications } from './useMedications';
import { useUserSettings } from './useUserSettings';
import { toast } from 'sonner';

interface NotificationState {
  permission: NotificationPermission;
  supported: boolean;
}

function isEmbeddedPreview() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function useMedicationReminders() {
  const { data: medications } = useActiveMedications();
  const { data: settings } = useUserSettings();
  const notificationTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const lastNotifiedRef = useRef<Map<string, string>>(new Map());

  const getNotificationState = useCallback((): NotificationState => {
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

    // Browsers often block permission prompts inside embedded iframes (like the Lovable preview)
    if (isEmbeddedPreview()) {
      toast.info("To enable notifications, open the app in a new tab (preview iframes may block the permission prompt).");
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        toast.success("Medication reminders enabled!");
        return true;
      } else {
        toast.error("Please enable notifications to receive medication reminders");
        return false;
      }
    } catch (error) {
      toast.error("Failed to request notification permission");
      return false;
    }
  }, [getNotificationState]);

  const showNotification = useCallback((medName: string, dosage: string, time: string) => {
    const { permission } = getNotificationState();

    if (permission !== 'granted') return;
    if (settings?.medication_reminders === false) return;

    // Prevent duplicate notifications for the same med at the same time
    const notificationKey = `${medName}-${time}`;
    const today = new Date().toDateString();
    if (lastNotifiedRef.current.get(notificationKey) === today) {
      return;
    }
    lastNotifiedRef.current.set(notificationKey, today);

    const notification = new Notification("💊 Medication Reminder", {
      body: `Time to take ${medName}${dosage ? ` (${dosage})` : ''}`,
      icon: '/favicon.ico',
      tag: notificationKey,
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Also show a toast in-app
    toast.info(`Time to take ${medName}${dosage ? ` (${dosage})` : ''}`, {
      duration: 10000,
    });
  }, [getNotificationState, settings?.medication_reminders]);

  const scheduleReminder = useCallback((
    medId: string,
    medName: string,
    dosage: string,
    reminderTime: string
  ) => {
    const [hours, minutes] = reminderTime.split(':').map(Number);
    const now = new Date();
    const scheduledTime = new Date();
    scheduledTime.setHours(hours, minutes, 0, 0);

    // If the time has passed today, schedule for tomorrow
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    const delay = scheduledTime.getTime() - now.getTime();

    // Clear existing timer for this med+time
    const timerKey = `${medId}-${reminderTime}`;
    if (notificationTimersRef.current.has(timerKey)) {
      clearTimeout(notificationTimersRef.current.get(timerKey)!);
    }

    // Schedule the notification
    const timer = setTimeout(() => {
      showNotification(medName, dosage, reminderTime);
      // Reschedule for tomorrow
      scheduleReminder(medId, medName, dosage, reminderTime);
    }, delay);

    notificationTimersRef.current.set(timerKey, timer);
  }, [showNotification]);

  const setupReminders = useCallback(() => {
    const { permission } = getNotificationState();
    if (permission !== 'granted') return;
    if (settings?.medication_reminders === false) return;

    // Clear all existing timers
    notificationTimersRef.current.forEach((timer) => clearTimeout(timer));
    notificationTimersRef.current.clear();

    // Set up reminders for each medication
    medications?.forEach((med) => {
      if (!med.reminder_enabled || !med.reminder_times) return;

      const times = Array.isArray(med.reminder_times) 
        ? med.reminder_times as string[]
        : [];

      times.forEach((time) => {
        scheduleReminder(med.id, med.name, med.dosage || '', time);
      });
    });
  }, [medications, getNotificationState, scheduleReminder, settings?.medication_reminders]);

  // Check for medications that should have been notified already today
  const checkMissedReminders = useCallback(() => {
    const { permission } = getNotificationState();
    if (permission !== 'granted') return;
    if (settings?.medication_reminders === false) return;

    const now = new Date();

    medications?.forEach((med) => {
      if (!med.reminder_enabled || !med.reminder_times) return;

      const times = Array.isArray(med.reminder_times)
        ? med.reminder_times as string[]
        : [];

      times.forEach((time) => {
        // If the reminder time is within the last 5 minutes, show it
        const [hours, minutes] = time.split(':').map(Number);
        const reminderDate = new Date();
        reminderDate.setHours(hours, minutes, 0, 0);

        const diffMs = now.getTime() - reminderDate.getTime();
        const diffMinutes = diffMs / (1000 * 60);

        if (diffMinutes >= 0 && diffMinutes <= 5) {
          showNotification(med.name, med.dosage || '', time);
        }
      });
    });
  }, [medications, getNotificationState, showNotification, settings?.medication_reminders]);

  // Set up reminders when medications change
  useEffect(() => {
    setupReminders();
    checkMissedReminders();

    return () => {
      notificationTimersRef.current.forEach((timer) => clearTimeout(timer));
      notificationTimersRef.current.clear();
    };
  }, [setupReminders, checkMissedReminders]);

  return {
    getNotificationState,
    requestPermission,
    setupReminders,
  };
}

// Hook to use in App.tsx to initialize reminders globally
export function useMedicationReminderInit() {
  const { getNotificationState, setupReminders } = useMedicationReminders();

  useEffect(() => {
    const { permission } = getNotificationState();
    if (permission === 'granted') {
      setupReminders();
    }
  }, [getNotificationState, setupReminders]);
}
