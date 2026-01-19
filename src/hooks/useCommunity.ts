import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string | null;
  category: string;
  start_date: string;
  end_date: string;
  target_count: number;
  target_unit: string;
  badge_reward: string | null;
  is_active: boolean;
  created_by: string | null;
  is_official: boolean;
  max_participants: number | null;
  created_at: string;
}

export interface ChallengeParticipant {
  id: string;
  challenge_id: string;
  user_id: string;
  display_name: string | null;
  current_progress: number;
  joined_at: string;
  completed_at: string | null;
  rank: number | null;
}

export interface SocialSettings {
  id: string;
  user_id: string;
  show_on_leaderboard: boolean;
  display_name: string | null;
  share_achievements: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChallengeTemplate {
  id: string;
  title: string;
  description: string | null;
  category: string;
  duration_type: 'weekly' | 'monthly';
  target_count: number;
  target_unit: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  badge_reward: string | null;
  is_featured: boolean;
  created_at: string;
}

// Fetch active community challenges
export function useCommunityChallenge() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["community_challenges", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_challenges")
        .select("*")
        .eq("is_active", true)
        .gte("end_date", new Date().toISOString())
        .order("start_date", { ascending: true });

      if (error) throw error;
      return data as CommunityChallenge[];
    },
    enabled: !!user,
  });
}

// Fetch challenges user has joined
export function useUserChallenges() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["user_challenges", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from("challenge_participants")
        .select(`
          *,
          challenge:community_challenges(*)
        `)
        .eq("user_id", user.id);

      if (error) throw error;
      return data as (ChallengeParticipant & { challenge: CommunityChallenge })[];
    },
    enabled: !!user,
  });
}

// Fetch leaderboard for a challenge
export function useChallengeLeaderboard(challengeId: string | null) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["challenge_leaderboard", challengeId],
    queryFn: async () => {
      if (!challengeId) return [];

      const { data, error } = await supabase
        .from("challenge_participants")
        .select("*")
        .eq("challenge_id", challengeId)
        .order("current_progress", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as ChallengeParticipant[];
    },
    enabled: !!user && !!challengeId,
  });
}

// Join a challenge
export function useJoinChallenge() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      challengeId,
      displayName,
    }: {
      challengeId: string;
      displayName?: string;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("challenge_participants")
        .insert({
          challenge_id: challengeId,
          user_id: user.id,
          display_name: displayName || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_challenges"] });
      queryClient.invalidateQueries({ queryKey: ["challenge_leaderboard"] });
      toast.success("Joined challenge!");
    },
    onError: () => {
      toast.error("Failed to join challenge");
    },
  });
}

// Leave a challenge
export function useLeaveChallenge() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (challengeId: string) => {
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("challenge_participants")
        .delete()
        .eq("challenge_id", challengeId)
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_challenges"] });
      queryClient.invalidateQueries({ queryKey: ["challenge_leaderboard"] });
      toast.success("Left challenge");
    },
    onError: () => {
      toast.error("Failed to leave challenge");
    },
  });
}

// Update progress
export function useUpdateChallengeProgress() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      challengeId,
      progress,
    }: {
      challengeId: string;
      progress: number;
    }) => {
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("challenge_participants")
        .update({ current_progress: progress })
        .eq("challenge_id", challengeId)
        .eq("user_id", user.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user_challenges"] });
      queryClient.invalidateQueries({ queryKey: ["challenge_leaderboard"] });
    },
  });
}

// Social settings
export function useSocialSettings() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["social_settings", user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data, error } = await supabase
        .from("social_settings")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as SocialSettings | null;
    },
    enabled: !!user,
  });
}

export function useUpdateSocialSettings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (settings: Partial<SocialSettings>) => {
      if (!user) throw new Error("Not authenticated");

      // Upsert social settings
      const { data, error } = await supabase
        .from("social_settings")
        .upsert({
          user_id: user.id,
          ...settings,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["social_settings"] });
      toast.success("Social settings updated");
    },
    onError: () => {
      toast.error("Failed to update social settings");
    },
  });
}

// Challenge templates
export function useChallengeTemplates() {
  return useQuery({
    queryKey: ["challenge_templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("challenge_templates")
        .select("*")
        .order("is_featured", { ascending: false });

      if (error) throw error;
      return data as ChallengeTemplate[];
    },
  });
}
