/**
 * Public credential verification — server-only helper. Resolves a
 * certificate code through the security-definer RPC (anon execute),
 * so the verify pages never read the certificates table directly.
 */
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

export interface VerifiedCredential {
  course_title: string;
  learner_name: string;
  issued_at: string;
  code: string;
}

export async function verifyCertificateCode(
  code: string,
): Promise<VerifiedCredential | null> {
  const clean = code.trim().toUpperCase();
  if (!/^MSSP-[A-Z0-9]{6}$/.test(clean)) return null;
  const client = await createServerSupabaseClient();
  const { data, error } = await client.rpc("meysuperpower_verify_certificate", {
    p_code: clean,
  });
  if (error || !data || (data as unknown[]).length === 0) return null;
  return (data as unknown as VerifiedCredential[])[0];
}
