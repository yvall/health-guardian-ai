import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export type BackupType = 'medical_records' | 'journals' | 'both';
export type BackupFrequency = 'daily' | 'weekly' | 'monthly';

export interface BackupSchedule {
  id: string;
  user_id: string;
  backup_type: BackupType;
  frequency: BackupFrequency;
  day_of_week: number | null;
  day_of_month: number | null;
  last_backup_at: string | null;
  next_backup_at: string | null;
  is_active: boolean;
  include_attachments: boolean;
  created_at: string;
  updated_at: string;
}

export function useBackupSchedules() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["backup_schedules", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("backup_schedules")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as BackupSchedule[];
    },
    enabled: !!user,
  });
}

export function useCreateBackupSchedule() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (schedule: {
      backup_type: BackupType;
      frequency: BackupFrequency;
      day_of_week?: number;
      day_of_month?: number;
      include_attachments?: boolean;
    }) => {
      if (!user) throw new Error("Not authenticated");

      // Calculate next backup date
      const now = new Date();
      let nextBackup = new Date();

      if (schedule.frequency === 'daily') {
        nextBackup.setDate(now.getDate() + 1);
        nextBackup.setHours(8, 0, 0, 0);
      } else if (schedule.frequency === 'weekly') {
        const dayOfWeek = schedule.day_of_week ?? 1; // Default Monday
        const daysUntil = (dayOfWeek - now.getDay() + 7) % 7 || 7;
        nextBackup.setDate(now.getDate() + daysUntil);
        nextBackup.setHours(8, 0, 0, 0);
      } else if (schedule.frequency === 'monthly') {
        const dayOfMonth = schedule.day_of_month ?? 1;
        nextBackup.setMonth(now.getMonth() + 1, dayOfMonth);
        nextBackup.setHours(8, 0, 0, 0);
      }

      const { data, error } = await supabase
        .from("backup_schedules")
        .insert({
          user_id: user.id,
          backup_type: schedule.backup_type,
          frequency: schedule.frequency,
          day_of_week: schedule.day_of_week ?? null,
          day_of_month: schedule.day_of_month ?? null,
          include_attachments: schedule.include_attachments ?? false,
          next_backup_at: nextBackup.toISOString(),
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backup_schedules"] });
      toast.success("Backup schedule created");
    },
    onError: () => {
      toast.error("Failed to create backup schedule");
    },
  });
}

export function useUpdateBackupSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<BackupSchedule> & { id: string }) => {
      const { data, error } = await supabase
        .from("backup_schedules")
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backup_schedules"] });
      toast.success("Backup schedule updated");
    },
    onError: () => {
      toast.error("Failed to update backup schedule");
    },
  });
}

export function useDeleteBackupSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("backup_schedules")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backup_schedules"] });
      toast.success("Backup schedule deleted");
    },
    onError: () => {
      toast.error("Failed to delete backup schedule");
    },
  });
}
