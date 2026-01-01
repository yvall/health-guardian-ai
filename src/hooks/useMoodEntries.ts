import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface MoodEntry {
  id: string;
  user_id: string;
  family_profile_id: string | null;
  mood: string;
  notes: string | null;
  recorded_at: string;
  created_at: string;
}

interface MoodEntryInsert {
  mood: string;
  notes?: string | null;
  recorded_at?: string;
  family_profile_id?: string | null;
}

export function useMoodEntries() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['mood_entries', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('mood_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('recorded_at', { ascending: false });
      
      if (error) throw error;
      return data as MoodEntry[];
    },
    enabled: !!user,
  });
}

export function useTodayMood() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['mood_entries', 'today', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { data, error } = await supabase
        .from('mood_entries')
        .select('*')
        .eq('user_id', user.id)
        .gte('recorded_at', today.toISOString())
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as MoodEntry | null;
    },
    enabled: !!user,
  });
}

export function useAddMoodEntry() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (entry: MoodEntryInsert) => {
      if (!user) throw new Error('User not authenticated');
      
      const { data, error } = await supabase
        .from('mood_entries')
        .insert({ ...entry, user_id: user.id })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mood_entries'] });
    },
  });
}

export function useUpdateMoodEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; mood?: string; notes?: string | null }) => {
      const { data, error } = await supabase
        .from('mood_entries')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mood_entries'] });
    },
  });
}

export function useDeleteMoodEntry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('mood_entries')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mood_entries'] });
    },
  });
}
