import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

/** Server-side anon client — RLS already permits the full intake path
 * (select/insert/update on responses + answers). Use until the
 * service_role key lands; never expose admin to the browser. */
export function supabaseServer() {
  return createClient(supabaseUrl, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
