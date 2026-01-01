import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface HdProfile {
  id: string;
  user_id: string;
  hd_type: string;
  authority: string | null;
  profile: string | null;
  definition: string | null;
  strategy: string | null;
  raw_chart: Record<string, unknown> | null;
  calculated_at: string;
  created_at: string;
  updated_at: string;
}

export function useHdProfile() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['hd_profile', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('user_hd_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data as HdProfile | null;
    },
    enabled: !!user,
  });
}

export function useCalculateHdProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (birthData: {
      birth_date: string;
      birth_time: string;
      birth_location: string;
      birth_timezone: string;
    }) => {
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase.functions.invoke('calculate-hd-profile', {
        body: birthData
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hd_profile'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

export function useDeleteHdProfile() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('User not authenticated');
      
      const { error } = await supabase
        .from('user_hd_profiles')
        .delete()
        .eq('user_id', user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hd_profile'] });
    },
  });
}
