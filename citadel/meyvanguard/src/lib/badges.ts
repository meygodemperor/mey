import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Badge evaluation — rules evaluated server-side on the events that
 * can earn them (act verification, academy completion, agency
 * founding, mentor seat). Idempotent: unique(hero,badge) + upsert.
 */
export async function evaluateBadges(sb: SupabaseClient, heroId: string): Promise<void> {
  const { data: badges } = await sb.from("meyvanguard_badges").select("id, slug");
  const bySlug = new Map<string, string>((badges ?? []).map((b) => [b.slug, b.id]));
  const award = async (slug: string, context: string) => {
    const id = bySlug.get(slug);
    if (!id) return;
    await sb.from("meyvanguard_hero_badges").upsert(
      { hero_id: heroId, badge_id: id, context },
      { onConflict: "hero_id,badge_id", ignoreDuplicates: true },
    );
  };

  const { count: verified } = await sb
    .from("meyvanguard_actions")
    .select("id", { count: "exact", head: true })
    .eq("hero_id", heroId)
    .eq("status", "verified");
  if ((verified ?? 0) >= 1) await award("first-vigil", "First verified act");
  if ((verified ?? 0) >= 12) await award("twelve-vigils", "Twelve verified acts");

  const { data: hero } = await sb
    .from("meyvanguard_heroes")
    .select("is_mentor")
    .eq("id", heroId)
    .maybeSingle();
  if (hero?.is_mentor) await award("mentor", "Mentor seat");

  const { data: cert } = await sb
    .from("meyvanguard_certificates")
    .select("code")
    .eq("hero_id", heroId)
    .maybeSingle();
  if (cert) await award("oath-sealed", `Certificate ${cert.code}`);

  const { data: founded } = await sb
    .from("meyvanguard_agencies")
    .select("name")
    .eq("founder_hero_id", heroId)
    .limit(1);
  if (founded && founded.length > 0) await award("founder", `Founded ${founded[0].name}`);
}
