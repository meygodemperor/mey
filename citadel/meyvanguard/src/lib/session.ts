import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Session hero resolution for route handlers: the signed-in user, and
 * their meyvanguard_heroes profile. Brand-new seats get a profile on
 * first action (rank C Recruit, name from their email handle) so votes
 * and progress always attach to a real hero row.
 */

export interface SessionHero {
  userId: string;
  heroId: string;
  name: string;
  handle: string;
  rank: string;
  wardId: string | null;
  wardSlug: string | null;
  corps: string;
  displayName: string;
  avatarPath: string | null;
  isCustodian: boolean;
  isMentor: boolean;
  lookingFor: string;
  /** v2: birth year (POPIA-minimal age input) + derived age in years (18 when unknown). */
  birthYear: number | null;
  ageYears: number;
  province: string;
  city: string;
  suburb: string;
  publicBio: string;
  showHandleOnly: boolean;
  /** v2 app-admin office (PLAN §8.7) — distinct from the symbolic Avatar seat. */
  appAdmin: boolean;
}

function db(): Promise<SupabaseClient> {
  return createServerSupabaseClient();
}

const HERO_COLS =
  "id, name, handle, rank, ward_id, corps, display_name, avatar_path, is_custodian, is_mentor, looking_for, birth_year, age_years, province, city, suburb, public_bio, show_handle_only, app_admin, meyvanguard_wards(slug)";

type HeroRow = {
  id: string;
  name: string;
  handle: string;
  rank: string;
  ward_id: string | null;
  corps: string;
  display_name: string;
  avatar_path: string | null;
  is_custodian: boolean;
  is_mentor: boolean;
  looking_for: string;
  birth_year: number | null;
  age_years: number | null;
  province: string | null;
  city: string | null;
  suburb: string | null;
  public_bio: string | null;
  show_handle_only: boolean | null;
  app_admin: boolean | null;
  meyvanguard_wards?: { slug: string } | { slug: string }[] | null;
};

function toSessionHero(userId: string, data: HeroRow): SessionHero {
  const ward = Array.isArray(data.meyvanguard_wards) ? data.meyvanguard_wards[0] : data.meyvanguard_wards;
  return {
    userId,
    heroId: data.id,
    name: data.name,
    handle: data.handle,
    rank: data.rank,
    wardId: data.ward_id,
    wardSlug: ward?.slug ?? null,
    corps: data.corps ?? "",
    displayName: data.display_name || data.name,
    avatarPath: data.avatar_path,
    isCustodian: !!data.is_custodian,
    isMentor: !!data.is_mentor,
    lookingFor: data.looking_for ?? "",
    birthYear: data.birth_year ?? null,
    ageYears: data.birth_year
      ? Math.max(0, new Date().getFullYear() - data.birth_year)
      : (data.age_years && data.age_years > 0 ? data.age_years : 18),
    province: data.province ?? "",
    city: data.city ?? "",
    suburb: data.suburb ?? "",
    publicBio: data.public_bio ?? "",
    showHandleOnly: !!data.show_handle_only,
    appAdmin: !!data.app_admin,
  };
}

export async function heroByUserId(userId: string): Promise<SessionHero | null> {
  const sb = await db();
  const { data } = await sb
    .from("meyvanguard_heroes")
    .select(HERO_COLS)
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return toSessionHero(userId, data as HeroRow);
}

function prettify(local: string): string {
  const words = local.replace(/[._-]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const nice = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  return nice || "New Hero";
}

export async function sessionHero(): Promise<SessionHero | null> {
  const sb = await db();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const existing = await heroByUserId(data.user.id);
  if (existing) return existing;

  const local = (data.user.email ?? "hero").split("@")[0].replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const slug = `${local || "hero"}-${data.user.id.slice(0, 4)}`;
  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const metaYear = Number(meta.birth_year);
  const { data: created, error } = await sb
    .from("meyvanguard_heroes")
    .insert({
      user_id: data.user.id,
      slug,
      name: prettify(local || "hero"),
      handle: `@${local || "hero"}`,
      town: "",
      rank: "C",
      skill: "",
      looking_for: "",
      birth_year: Number.isFinite(metaYear) && metaYear >= 1900 && metaYear <= 2100 ? metaYear : null,
      province: typeof meta.province === "string" ? meta.province.slice(0, 80) : "",
      city: typeof meta.city === "string" ? meta.city.slice(0, 80) : "",
      suburb: typeof meta.suburb === "string" ? meta.suburb.slice(0, 80) : "",
    })
    .select(HERO_COLS)
    .maybeSingle();
  if (error || !created) return null;
  return toSessionHero(data.user.id, created as HeroRow);
}
