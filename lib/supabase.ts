import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Keep static builds deployable before environment variables are configured.
export const isSupabaseConfigured = Boolean(url && publishableKey);
export const supabase = createClient(url || 'https://placeholder.supabase.co', publishableKey || 'missing-publishable-key');
