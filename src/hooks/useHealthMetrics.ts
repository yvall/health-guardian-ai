import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Tables, TablesInsert } from '@/integrations/supabase/types';

export function useHealthMetrics() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['health_metrics', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('health_metrics')
        .select('*')
        .eq('user_id', user.id)
        .order('measured_at', { ascending: false });
      
      if (error) throw error;
      return data as Tables<'health_metrics'>[];
    },
    enabled: !!user,
  });
}

type MetricType = 'heart_rate' | 'blood_pressure' | 'blood_sugar' | 'temperature' | 'weight' | 'oxygen_saturation' | 'height' | 'bmi';

export function useLatestHealthMetrics() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['health_metrics', 'latest', user?.id],
    queryFn: async () => {
      if (!user) return {};
      
      // Get the latest metric for each type
      const metricTypes: MetricType[] = ['heart_rate', 'blood_pressure', 'blood_sugar', 'temperature', 'weight', 'oxygen_saturation'];
      const latestMetrics: Record<string, Tables<'health_metrics'>> = {};
      
      for (const type of metricTypes) {
        const { data, error } = await supabase
          .from('health_metrics')
          .select('*')
          .eq('user_id', user.id)
          .eq('metric_type', type)
          .order('measured_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        if (error) throw error;
        if (data) {
          latestMetrics[type] = data;
        }
      }
      
      return latestMetrics;
    },
    enabled: !!user,
  });
}

export function useAddHealthMetric() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (metric: Omit<TablesInsert<'health_metrics'>, 'user_id'>) => {
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('health_metrics')
        .insert({ ...metric, user_id: user.id })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health_metrics'] });
    },
  });
}

export function useDeleteHealthMetric() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('health_metrics')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['health_metrics'] });
    },
  });
}
