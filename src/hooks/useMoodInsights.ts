import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { invokeWithSession } from './useSessionRefresh';
import { toast } from 'sonner';

interface MoodInsight {
  id: string;
  user_id: string;
  insight_type: 'trigger' | 'pattern' | 'prediction';
  content: string;
  metadata: Record<string, any>;
  confidence: number;
  expires_at: string | null;
  created_at: string;
}

export function useMoodInsights() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['mood_insights', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('mood_insights')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as MoodInsight[];
    },
    enabled: !!user,
  });
}

export function useMoodPrediction() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['mood_prediction', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('mood_insights')
        .select('*')
        .eq('user_id', user.id)
        .eq('insight_type', 'prediction')
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as MoodInsight | null;
    },
    enabled: !!user,
  });
}

export function useAnalyzePatterns() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await invokeWithSession('analyze-journal-patterns', {});
      if (response?.error) {
        // Check for "not enough data" error and show a helpful toast instead
        if (response.message?.includes('at least 3')) {
          throw new Error('NOT_ENOUGH_DATA');
        }
        throw new Error(response.error);
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mood_insights'] });
      queryClient.invalidateQueries({ queryKey: ['mood_prediction'] });
      toast.success('Insights updated!');
    },
    onError: (error: Error) => {
      if (error.message === 'NOT_ENOUGH_DATA') {
        toast.info('Need at least 3 journal entries or mood records for analysis', {
          description: 'Keep journaling to unlock AI insights!',
        });
      } else {
        toast.error(error.message || 'Failed to analyze patterns');
      }
    },
  });
}

export function useMoodPredictionsEnabled() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['mood_predictions_enabled', user?.id],
    queryFn: async () => {
      if (!user) return true;
      const { data, error } = await supabase
        .from('user_settings')
        .select('mood_predictions_enabled')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data?.mood_predictions_enabled ?? true;
    },
    enabled: !!user,
  });
}

export function useUpdateMoodPredictionsEnabled() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (enabled: boolean) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('user_settings')
        .update({ mood_predictions_enabled: enabled })
        .eq('user_id', user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mood_predictions_enabled'] });
      toast.success('Settings updated');
    },
  });
}
