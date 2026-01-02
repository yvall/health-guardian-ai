import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

interface ShareLink {
  id: string;
  user_id: string;
  record_id: string;
  record_ids: string[] | null;
  share_token: string;
  expires_at: string;
  max_accesses: number | null;
  access_count: number;
  recipient_email: string | null;
  recipient_name: string | null;
  owner_email: string | null;
  created_at: string;
  last_accessed_at: string | null;
  is_revoked: boolean;
}

interface CreateShareParams {
  recordId?: string;
  recordIds?: string[];
  expiresInHours: number;
  maxAccesses?: number | null;
  recipientEmail?: string;
  recipientName?: string;
  ownerEmail?: string;
  ownerName?: string;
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
        // Match either single record_id or record_ids containing this ID
        query = query.or(`record_id.eq.${recordId},record_ids.cs.{${recordId}}`);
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
      recordIds,
      expiresInHours,
      maxAccesses,
      recipientEmail,
      recipientName,
      ownerEmail,
      ownerName,
    }: CreateShareParams) => {
      if (!user) throw new Error("User not authenticated");

      const shareToken = generateSecureToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + expiresInHours);

      // Determine if this is a single record or bundle
      const isBundled = recordIds && recordIds.length > 0;
      
      const insertData: any = {
        user_id: user.id,
        share_token: shareToken,
        expires_at: expiresAt.toISOString(),
        max_accesses: maxAccesses || null,
        recipient_email: recipientEmail || null,
        recipient_name: recipientName || null,
        owner_email: ownerEmail || null,
      };

      if (isBundled) {
        insertData.record_ids = recordIds;
        insertData.record_id = recordIds[0]; // Keep first one for backward compat
      } else if (recordId) {
        insertData.record_id = recordId;
      }

      const { data, error } = await supabase
        .from("medical_record_shares")
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      
      // If recipient email is provided, send the share notification email
      if (recipientEmail && recipientName) {
        try {
          const shareUrl = getShareUrl(shareToken);
          
          // Fetch record titles for the email
          const idsToFetch = isBundled ? recordIds! : [recordId!];
          const { data: records } = await supabase
            .from("medical_records")
            .select("title")
            .in("id", idsToFetch);
          
          const recordTitles = records?.map(r => r.title) || ["Medical Record"];

          const response = await supabase.functions.invoke("send-share-notification", {
            body: {
              type: "share_created",
              recipientEmail,
              recipientName,
              shareUrl,
              recordTitles,
              ownerName: ownerName || "A patient",
              expiresAt: expiresAt.toISOString(),
            },
          });

          if (response.error) {
            console.error("Failed to send share notification email:", response.error);
            // Don't fail the share creation if email fails
          }
        } catch (emailError) {
          console.error("Error sending share notification:", emailError);
        }
      }

      return data as ShareLink;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["medical_record_shares"] });
      if (variables.recordId) {
        queryClient.invalidateQueries({ queryKey: ["medical_record_shares", variables.recordId] });
      }
      if (variables.recordIds) {
        variables.recordIds.forEach(id => {
          queryClient.invalidateQueries({ queryKey: ["medical_record_shares", id] });
        });
      }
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
