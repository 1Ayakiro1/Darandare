import { supabase } from '@/lib/supabase';
import type { AdminAction } from '@/types/admin';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

/**
 * Unified admin panel API client.
 * All admin actions go through a single Edge Function to minimize invocations.
 */
export async function adminPanelApi<T = unknown>(
  action: AdminAction,
  params: Record<string, unknown> = {}
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(`${SUPABASE_URL}/functions/v1/admin-panel`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    body: JSON.stringify({ action, params }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Admin API error: ${response.status}`);
  }

  return data as T;
}
