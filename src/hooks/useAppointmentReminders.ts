import { useEffect, useRef, useCallback } from 'react';
import { useUpcomingAppointments } from './useAppointments';
import { useUserSettings } from './useUserSettings';
import { toast } from 'sonner';
import { format, differenceInMinutes } from 'date-fns';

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

export function useAppointmentReminders() {
  const { data: appointments } = useUpcomingAppointments();
  const { data: settings } = useUserSettings();
  const notificationTimersRef = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const lastNotifiedRef = useRef<Set<string>>(new Set());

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

    if (isEmbeddedPreview()) {
      toast.info("To enable notifications, open the app in a new tab (preview iframes may block the permission prompt).");
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        toast.success("Appointment reminders enabled!");
        return true;
      } else {
        toast.error("Please enable notifications to receive appointment reminders");
        return false;
      }
    } catch (error) {
      toast.error("Failed to request notification permission");
      return false;
    }
  }, [getNotificationState]);

  const showNotification = useCallback((title: string, appointmentDate: Date, doctorName?: string | null) => {
    const { permission } = getNotificationState();

    if (permission !== 'granted') return;
    if (settings?.appointment_reminders === false) return;

    const notificationKey = `appt-${title}-${appointmentDate.toISOString()}`;
    if (lastNotifiedRef.current.has(notificationKey)) {
      return;
    }
    lastNotifiedRef.current.add(notificationKey);

    const timeStr = format(appointmentDate, 'h:mm a');
    const body = doctorName 
      ? `${title} with ${doctorName} at ${timeStr}`
      : `${title} at ${timeStr}`;

    const notification = new Notification("📅 Appointment Reminder", {
      body,
      icon: '/favicon.ico',
      tag: notificationKey,
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    toast.info(body, {
      duration: 10000,
    });
  }, [getNotificationState, settings?.appointment_reminders]);

  const scheduleReminder = useCallback((
    appointmentId: string,
    title: string,
    appointmentDate: Date,
    reminderMinutesBefore: number,
    doctorName?: string | null
  ) => {
    const now = new Date();
    const reminderTime = new Date(appointmentDate.getTime() - reminderMinutesBefore * 60 * 1000);

    // If the reminder time has passed, don't schedule
    if (reminderTime <= now) {
      return;
    }

    const delay = reminderTime.getTime() - now.getTime();

    // Clear existing timer for this appointment
    const timerKey = appointmentId;
    if (notificationTimersRef.current.has(timerKey)) {
      clearTimeout(notificationTimersRef.current.get(timerKey)!);
    }

    // Schedule the notification
    const timer = setTimeout(() => {
      showNotification(title, appointmentDate, doctorName);
    }, delay);

    notificationTimersRef.current.set(timerKey, timer);
  }, [showNotification]);

  const setupReminders = useCallback(() => {
    const { permission } = getNotificationState();
    if (permission !== 'granted') return;
    if (settings?.appointment_reminders === false) return;

    // Clear all existing timers
    notificationTimersRef.current.forEach((timer) => clearTimeout(timer));
    notificationTimersRef.current.clear();

    // Set up reminders for each upcoming appointment
    appointments?.forEach((apt) => {
      if (!apt.reminder_enabled) return;

      const appointmentDate = new Date(apt.appointment_date);
      const reminderMinutes = apt.reminder_minutes_before ?? 60;

      scheduleReminder(
        apt.id,
        apt.title,
        appointmentDate,
        reminderMinutes,
        apt.doctor_name
      );
    });
  }, [appointments, getNotificationState, scheduleReminder, settings?.appointment_reminders]);

  // Check for appointments happening very soon (within reminder window)
  const checkImmediateReminders = useCallback(() => {
    const { permission } = getNotificationState();
    if (permission !== 'granted') return;
    if (settings?.appointment_reminders === false) return;

    const now = new Date();

    appointments?.forEach((apt) => {
      if (!apt.reminder_enabled) return;

      const appointmentDate = new Date(apt.appointment_date);
      const reminderMinutes = apt.reminder_minutes_before ?? 60;
      const minutesUntil = differenceInMinutes(appointmentDate, now);

      // If appointment is within the reminder window and hasn't been notified
      if (minutesUntil > 0 && minutesUntil <= reminderMinutes) {
        showNotification(apt.title, appointmentDate, apt.doctor_name);
      }
    });
  }, [appointments, getNotificationState, showNotification, settings?.appointment_reminders]);

  // Set up reminders when appointments change
  useEffect(() => {
    setupReminders();
    checkImmediateReminders();

    return () => {
      notificationTimersRef.current.forEach((timer) => clearTimeout(timer));
      notificationTimersRef.current.clear();
    };
  }, [setupReminders, checkImmediateReminders]);

  return {
    getNotificationState,
    requestPermission,
    setupReminders,
  };
}

// Hook to use in App.tsx to initialize reminders globally
export function useAppointmentReminderInit() {
  const { getNotificationState, setupReminders } = useAppointmentReminders();

  useEffect(() => {
    const { permission } = getNotificationState();
    if (permission === 'granted') {
      setupReminders();
    }
  }, [getNotificationState, setupReminders]);
}
