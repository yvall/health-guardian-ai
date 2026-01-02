import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

interface ShareLink {
  id: string;
  user_id: string;
  record_id: string;
  share_token: string;
  expires_at: string;
  max_accesses: number | null;
  access_count: number;
  recipient_email: string | null;
  recipient_name: string | null;
  created_at: string;
  last_accessed_at: string | null;
  is_revoked: boolean;
}

interface CreateShareParams {
  recordId: string;
  expiresInHours: number;
  maxAccesses?: number | null;
  recipientEmail?: string;
  recipientName?: string;
}

// Generate a secure random token
function generateSecureToken(length: number = 32): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function useMedicalRecordShares(recordId?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["medical_record_shares", recordId],
    queryFn: async () => {
      let query = supabase
        .from("medical_record_shares")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });

      if (recordId) {
        query = query.eq("record_id", recordId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as ShareLink[];
    },
    enabled: !!user,
  });
}

export function useCreateShareLink() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      recordId,
      expiresInHours,
      maxAccesses,
      recipientEmail,
      recipientName,
    }: CreateShareParams) => {
      if (!user) throw new Error("User not authenticated");

      const shareToken = generateSecureToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + expiresInHours);

      const { data, error } = await supabase
        .from("medical_record_shares")
        .insert({
          user_id: user.id,
          record_id: recordId,
          share_token: shareToken,
          expires_at: expiresAt.toISOString(),
          max_accesses: maxAccesses || null,
          recipient_email: recipientEmail || null,
          recipient_name: recipientName || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data as ShareLink;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["medical_record_shares"] });
      queryClient.invalidateQueries({ queryKey: ["medical_record_shares", variables.recordId] });
    },
  });
}

export function useRevokeShareLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase
        .from("medical_record_shares")
        .update({ is_revoked: true })
        .eq("id", shareId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medical_record_shares"] });
    },
  });
}

export function useDeleteShareLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (shareId: string) => {
      const { error } = await supabase
        .from("medical_record_shares")
        .delete()
        .eq("id", shareId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["medical_record_shares"] });
    },
  });
}

export function getShareUrl(token: string): string {
  // Use the current origin for the share page
  return `${window.location.origin}/shared-record/${token}`;
}
