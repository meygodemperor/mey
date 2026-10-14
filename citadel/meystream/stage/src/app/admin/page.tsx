import { createMeyServerClient } from "@meygod/auth/server";
import { MeyAdminGate } from "@/components/admin/MeyAdminGate";
import { MeyStreamAdminForm } from "@/components/admin/MeyStreamAdminForm";
import type { StreamStateRow } from "@/lib/stream-live";

/**
 * MeyStream admin console. The gate handles sign-in + allowlist in the
 * browser; RLS on the tables is the real guard. The current row is read
 * server-side (public read) so the form opens with the on-air values.
 */
export default async function StreamAdmin() {
  const supabase = await createMeyServerClient();
  const { data } = await supabase.from("meystream_state").select("*").eq("id", 1).maybeSingle();

  return (
    <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center gap-6 px-6 py-16">
      <MeyAdminGate>
        {data ? <MeyStreamAdminForm initial={data as unknown as StreamStateRow} /> : null}
      </MeyAdminGate>
    </main>
  );
}
