// Typed Supabase client singleton.
// The Database generic on createClient enables automatic row type inference
// on .from('table_name') — never pass a generic type argument to .from().
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[SyncBoard] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. ' +
    'Database features will not work. Set these in your .env file.'
  );
}

export const supabase = createClient<Database>(
  supabaseUrl ?? '',
  supabaseAnonKey ?? ''
);
