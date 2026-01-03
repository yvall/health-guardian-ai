import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface WellnessSuggestion {
  id: string;
  conversation_id: string | null;
  user_id: string;
  suggestion_text: string;
  category: 'mindfulness' | 'activity' | 'social' | 'rest' | 'reflection' | 'other';
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  decline_reason: string | null;
  rating: number | null;
  feedback_comment: string | null;
  accepted_at: string | null;
  declined_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface SuggestionFollowup {
  id: string;
  suggestion_id: string;
  user_id: string;
  scheduled_for: string;
  completed: boolean;
  response: string | null;
  created_at: string;
}

// Get pending suggestions
export function usePendingSuggestions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wellness_suggestions', 'pending', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('wellness_suggestions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as WellnessSuggestion[];
    },
    enabled: !!user,
  });
}

// Get accepted (active) suggestions
export function useActiveSuggestions() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wellness_suggestions', 'active', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('wellness_suggestions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'accepted')
        .order('accepted_at', { ascending: false });

      if (error) throw error;
      return (data || []) as WellnessSuggestion[];
    },
    enabled: !!user,
  });
}

// Get all suggestions history
export function useSuggestionHistory() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wellness_suggestions', 'history', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('wellness_suggestions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return (data || []) as WellnessSuggestion[];
    },
    enabled: !!user,
  });
}

// Create a suggestion (called when AI generates one)
export function useCreateSuggestion() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      conversationId,
      suggestionText,
      category,
    }: {
      conversationId?: string;
      suggestionText: string;
      category: WellnessSuggestion['category'];
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('wellness_suggestions')
        .insert({
          user_id: user.id,
          conversation_id: conversationId || null,
          suggestion_text: suggestionText,
          category,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;
      return data as WellnessSuggestion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellness_suggestions'] });
    },
  });
}

// Accept a suggestion
export function useAcceptSuggestion() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (suggestionId: string) => {
      if (!user) throw new Error('Not authenticated');

      // Update suggestion status
      const { data: suggestion, error } = await supabase
        .from('wellness_suggestions')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
        })
        .eq('id', suggestionId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      // Create follow-up reminders (1 day, 3 days, 7 days)
      const followups = [1, 3, 7].map(days => {
        const scheduledFor = new Date();
        scheduledFor.setDate(scheduledFor.getDate() + days);
        return {
          suggestion_id: suggestionId,
          user_id: user.id,
          scheduled_for: scheduledFor.toISOString(),
          completed: false,
        };
      });

      const { error: followupError } = await supabase
        .from('suggestion_followups')
        .insert(followups);

      if (followupError) {
        console.error('Failed to create follow-ups:', followupError);
      }

      return suggestion as WellnessSuggestion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellness_suggestions'] });
      queryClient.invalidateQueries({ queryKey: ['suggestion_followups'] });
    },
  });
}

// Decline a suggestion
export function useDeclineSuggestion() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      suggestionId,
      reason,
    }: {
      suggestionId: string;
      reason?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('wellness_suggestions')
        .update({
          status: 'declined',
          declined_at: new Date().toISOString(),
          decline_reason: reason || null,
        })
        .eq('id', suggestionId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data as WellnessSuggestion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellness_suggestions'] });
    },
  });
}

// Complete a suggestion with rating and feedback
// Also updates matching wellness goals automatically
export function useCompleteSuggestion() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      suggestionId,
      rating,
      feedbackComment,
    }: {
      suggestionId: string;
      rating: number;
      feedbackComment?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      // Get the suggestion to know its category
      const { data: suggestion, error: fetchError } = await supabase
        .from('wellness_suggestions')
        .select('category')
        .eq('id', suggestionId)
        .single();

      if (fetchError) throw fetchError;

      // Update suggestion status
      const { data, error } = await supabase
        .from('wellness_suggestions')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          rating,
          feedback_comment: feedbackComment || null,
        })
        .eq('id', suggestionId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;

      // Find and update matching active goals
      const { data: matchingGoals } = await supabase
        .from('wellness_goals')
        .select('id, title, current_count, target_count')
        .eq('user_id', user.id)
        .eq('category', suggestion.category)
        .eq('is_completed', false);

      if (matchingGoals && matchingGoals.length > 0) {
        for (const goal of matchingGoals) {
          const newCount = Math.min(goal.current_count + 1, goal.target_count);
          const isCompleted = newCount >= goal.target_count;

          await supabase
            .from('wellness_goals')
            .update({
              current_count: newCount,
              is_completed: isCompleted,
            })
            .eq('id', goal.id);

          // Show progress toast
          if (isCompleted) {
            toast.success(`🎉 Goal completed: "${goal.title}"!`);
          } else {
            toast.info(`Goal progress: ${newCount}/${goal.target_count} - ${goal.title}`);
          }
        }
      }

      return data as WellnessSuggestion;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellness_suggestions'] });
      queryClient.invalidateQueries({ queryKey: ['wellness_goals'] });
      queryClient.invalidateQueries({ queryKey: ['active_wellness_goals'] });
    },
  });
}

// Get pending follow-ups
export function usePendingFollowups() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['suggestion_followups', 'pending', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const now = new Date().toISOString();
      
      const { data, error } = await supabase
        .from('suggestion_followups')
        .select(`
          *,
          wellness_suggestions (*)
        `)
        .eq('user_id', user.id)
        .eq('completed', false)
        .lte('scheduled_for', now)
        .order('scheduled_for', { ascending: true });

      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });
}

// Complete a follow-up
export function useCompleteFollowup() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      followupId,
      response,
    }: {
      followupId: string;
      response?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('suggestion_followups')
        .update({
          completed: true,
          response: response || null,
        })
        .eq('id', followupId)
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      return data as SuggestionFollowup;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suggestion_followups'] });
    },
  });
}
