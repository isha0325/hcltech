import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';
import { AppError } from '../middleware/error.middleware';

let cachedClient: SupabaseClient | null = null;

/**
 * Returns the configured Supabase service-role client.
 * Throws a 503 AppError if Supabase credentials are not set.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(
      503,
      'SUPABASE_NOT_CONFIGURED',
      'Supabase URL or service role key is missing in environment configuration'
    );
  }

  cachedClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}
