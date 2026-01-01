import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

export type SummaryFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

interface JournalSummarySettings {
  id: string;
  user_id: string;
  frequency: SummaryFrequency;
  opt_in: boolean;
  last_summary_date: string | null;
  created_at: string;
  updated_at: string;
}

interface JournalSummary {
  id: string;
  user_id: string;
  content: string;
  period_start: string;
  period_end: string;
  journal_count: number;
  is_read: boolean;
  created_at: string;
}

export function useJournalSummarySettings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['journal-summary-settings', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('journal_summary_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      
      // Return default settings if none exist
      if (!data) {
        return {
          frequency: 'monthly' as SummaryFrequency,
          opt_in: true,
          last_summary_date: null,
        };
      }
      
      return data as JournalSummarySettings;
    },
    enabled: !!user,
  });
}

export function useUpdateJournalSummarySettings() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (settings: { frequency?: SummaryFrequency; opt_in?: boolean }) => {
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('journal_summary_settings')
        .upsert({
          user_id: user.id,
          ...settings,
        }, { onConflict: 'user_id' })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-summary-settings'] });
      toast({
        title: 'Settings saved',
        description: 'Your journal summary preferences have been updated.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to save settings. Please try again.',
        variant: 'destructive',
      });
      console.error('Error updating settings:', error);
    },
  });
}

export function useJournalSummaries() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['journal-summaries', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('journal_summaries')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as JournalSummary[];
    },
    enabled: !!user,
  });
}

export function useGenerateJournalSummary() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ periodStart, periodEnd }: { periodStart: string; periodEnd: string }) => {
      // Get fresh session to ensure valid JWT
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) {
        // Try to refresh the session
        const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
        if (refreshError || !refreshData.session) {
          throw new Error('Not authenticated. Please log in again.');
        }
      }

      const response = await supabase.functions.invoke('generate-journal-summary', {
        body: { periodStart, periodEnd },
      });

      if (response.error) throw response.error;
      if (response.data?.error) {
        if (response.data.noJournals) {
          throw new Error('No journals found in this period');
        }
        throw new Error(response.data.error);
      }
      
      return response.data.summary;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-summaries'] });
      queryClient.invalidateQueries({ queryKey: ['journal-summary-settings'] });
      toast({
        title: 'Summary created!',
        description: 'Your journal summary has been generated.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to generate summary.',
        variant: 'destructive',
      });
    },
  });
}

export function useMarkSummaryRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (summaryId: string) => {
      const { error } = await supabase
        .from('journal_summaries')
        .update({ is_read: true })
        .eq('id', summaryId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-summaries'] });
    },
  });
}

export function useDeleteJournalSummary() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (summaryId: string) => {
      const { error } = await supabase
        .from('journal_summaries')
        .delete()
        .eq('id', summaryId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal-summaries'] });
      toast({
        title: 'Summary deleted',
        description: 'The journal summary has been removed.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete summary.',
        variant: 'destructive',
      });
    },
  });
}

// Helper to check if a new summary is due
export function useSummaryDueCheck() {
  const { data: settings } = useJournalSummarySettings();
  const { mutate: generateSummary, isPending } = useGenerateJournalSummary();
  const { toast } = useToast();

  const checkAndGenerateSummary = () => {
    if (!settings || !settings.opt_in || isPending) return;

    const now = new Date();
    const lastSummary = settings.last_summary_date ? new Date(settings.last_summary_date) : null;

    // Calculate period based on frequency
    let periodStart: Date;
    let shouldGenerate = false;

    switch (settings.frequency) {
      case 'daily':
        periodStart = new Date(now);
        periodStart.setDate(periodStart.getDate() - 1);
        shouldGenerate = !lastSummary || (now.getTime() - lastSummary.getTime()) >= 24 * 60 * 60 * 1000;
        break;
      case 'weekly':
        periodStart = new Date(now);
        periodStart.setDate(periodStart.getDate() - 7);
        shouldGenerate = !lastSummary || (now.getTime() - lastSummary.getTime()) >= 7 * 24 * 60 * 60 * 1000;
        break;
      case 'biweekly':
        periodStart = new Date(now);
        periodStart.setDate(periodStart.getDate() - 14);
        shouldGenerate = !lastSummary || (now.getTime() - lastSummary.getTime()) >= 14 * 24 * 60 * 60 * 1000;
        break;
      case 'monthly':
      default:
        periodStart = new Date(now);
        periodStart.setMonth(periodStart.getMonth() - 1);
        shouldGenerate = !lastSummary || (now.getTime() - lastSummary.getTime()) >= 30 * 24 * 60 * 60 * 1000;
        break;
    }

    if (shouldGenerate) {
      toast({
        title: 'Generating summary...',
        description: 'Creating your journal summary.',
      });
      generateSummary({
        periodStart: periodStart.toISOString(),
        periodEnd: now.toISOString(),
      });
    }
  };

  return { checkAndGenerateSummary, isPending };
}
