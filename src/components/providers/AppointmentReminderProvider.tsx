import { useAppointmentReminderInit } from '@/hooks/useAppointmentReminders';

export function AppointmentReminderProvider({ children }: { children: React.ReactNode }) {
  useAppointmentReminderInit();
  return <>{children}</>;
}
