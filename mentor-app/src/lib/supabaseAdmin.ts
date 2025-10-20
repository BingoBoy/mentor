import { createClient } from '@supabase/supabase-js';

// Server-side Supabase-klient med service role. Skal kun brukes i API-ruter.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);


