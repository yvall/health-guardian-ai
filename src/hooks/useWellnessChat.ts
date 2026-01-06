import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface WellnessMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface WellnessConversation {
  id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

// Get or create today's conversation
export function useWellnessConversation() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wellness_conversation', user?.id],
    queryFn: async () => {
      if (!user) return null;

      // Get most recent conversation
      const { data: existing, error } = await supabase
        .from('wellness_conversations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      
      // If we have a recent conversation (within last 24 hours), use it
      if (existing) {
        const createdAt = new Date(existing.created_at);
        const now = new Date();
        const hoursDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
        
        if (hoursDiff < 24) {
          return existing as WellnessConversation;
        }
      }

      // Create a new conversation
      const { data: newConvo, error: createError } = await supabase
        .from('wellness_conversations')
        .insert({ user_id: user.id })
        .select()
        .single();

      if (createError) throw createError;
      return newConvo as WellnessConversation;
    },
    enabled: !!user,
  });
}

// Get messages for a conversation
export function useWellnessMessages(conversationId: string | undefined) {
  return useQuery({
    queryKey: ['wellness_messages', conversationId],
    queryFn: async () => {
      if (!conversationId) return [];

      const { data, error } = await supabase
        .from('wellness_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data || []) as WellnessMessage[];
    },
    enabled: !!conversationId,
  });
}

// Send a message and get AI response with streaming
export function useSendWellnessMessage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      conversationId,
      content,
      onDelta,
      onDone,
    }: {
      conversationId: string;
      content: string;
      onDelta: (delta: string) => void;
      onDone: (fullResponse: string) => void;
    }) => {
      if (!user) throw new Error('Not authenticated');

      // Save user message
      const { data: userMessage, error: saveError } = await supabase
        .from('wellness_messages')
        .insert({
          conversation_id: conversationId,
          user_id: user.id,
          role: 'user',
          content,
        })
        .select()
        .single();

      if (saveError) throw saveError;

      // Get auth token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('No session');

      // Call the edge function with streaming
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(
        `${supabaseUrl}/functions/v1/wellness-chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            messages: [{ role: 'user', content }],
            conversationId,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to get AI response');
      }

      if (!response.body) throw new Error('No response body');

      // Stream the response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullResponse = '';
      let textBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        textBuffer += decoder.decode(value, { stream: true });

        // Process line-by-line
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              fullResponse += content;
              onDelta(content);
            }
          } catch {
            // Incomplete JSON, put it back
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      // Final flush
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split('\n')) {
          if (!raw) continue;
          if (raw.endsWith('\r')) raw = raw.slice(0, -1);
          if (raw.startsWith(':') || raw.trim() === '') continue;
          if (!raw.startsWith('data: ')) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const deltaContent = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (deltaContent) {
              fullResponse += deltaContent;
              onDelta(deltaContent);
            }
          } catch { /* ignore */ }
        }
      }

      // Save assistant message
      const { error: assistantSaveError } = await supabase
        .from('wellness_messages')
        .insert({
          conversation_id: conversationId,
          user_id: user.id,
          role: 'assistant',
          content: fullResponse,
        });

      if (assistantSaveError) {
        console.error('Failed to save assistant message:', assistantSaveError);
      }

      onDone(fullResponse);
      return { userMessage, fullResponse };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: ['wellness_messages', variables.conversationId] 
      });
    },
  });
}

// Create new conversation
export function useCreateWellnessConversation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('wellness_conversations')
        .insert({ user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data as WellnessConversation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wellness_conversation'] });
    },
  });
}
