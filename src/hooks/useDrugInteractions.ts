import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Tables, TablesInsert } from '@/integrations/supabase/types';

export function useDrugInteractions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['drug_interactions', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('drug_interactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Tables<'drug_interactions'>[];
    },
    enabled: !!user,
  });
}

export function useUnacknowledgedInteractions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['drug_interactions', 'unacknowledged', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('drug_interactions')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_acknowledged', false)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Tables<'drug_interactions'>[];
    },
    enabled: !!user,
  });
}

export function useAcknowledgeInteraction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from('drug_interactions')
        .update({ is_acknowledged: true })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drug_interactions'] });
    },
  });
}

export function useAddDrugInteraction() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (interaction: Omit<TablesInsert<'drug_interactions'>, 'user_id'>) => {
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('drug_interactions')
        .insert({ ...interaction, user_id: user.id })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drug_interactions'] });
    },
  });
}

export function useDeleteDrugInteraction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('drug_interactions')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drug_interactions'] });
    },
  });
}
