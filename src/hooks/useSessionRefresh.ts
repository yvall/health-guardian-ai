import { supabase } from '@/integrations/supabase/client';

/**
 * Ensures a valid session exists before making authenticated requests.
 * Call this before invoking edge functions or making authenticated API calls.
 */
export async function ensureValidSession() {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  
  if (sessionError || !session) {
    // Try to refresh the session
    const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError || !refreshData.session) {
      throw new Error('Not authenticated. Please log in again.');
    }
    return refreshData.session;
  }
  
  // Check if token is about to expire (within 60 seconds)
  const expiresAt = session.expires_at;
  if (expiresAt) {
    const now = Math.floor(Date.now() / 1000);
    if (expiresAt - now < 60) {
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError || !refreshData.session) {
        throw new Error('Session expired. Please log in again.');
      }
      return refreshData.session;
    }
  }
  
  return session;
}

/**
 * Wrapper for supabase.functions.invoke that handles session refresh automatically
 */
export async function invokeWithSession<T = any>(
  functionName: string,
  options?: { body?: Record<string, any> }
): Promise<T> {
  await ensureValidSession();
  
  const { data, error } = await supabase.functions.invoke(functionName, options);
  
  if (error) {
    // If we get a 401, try refreshing and retrying once
    if (error.message?.includes('401') || error.message?.includes('JWT')) {
      await supabase.auth.refreshSession();
      const { data: retryData, error: retryError } = await supabase.functions.invoke(functionName, options);
      if (retryError) throw retryError;
      return retryData;
    }
    throw error;
  }
  
  return data;
}
