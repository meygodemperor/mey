import type { FeedEntry } from "@meygod/core";
import { getSurvey } from "@/surveys/registry";
import { supabase } from "./client";

interface ResponseRow {
  id: string;
  guest_key: string;
  attending: boolean | null;
  donated: number;
}

interface AnswerRow {
  response_id: string;
  field_key: string;
  value: unknown;
}

function stringify(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map(String).join(" · ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

/** Live public feed for a survey slug. Throws when tables are missing. */
export async function getLiveFeed(slug: string): Promise<FeedEntry[]> {
  const bundle = getSurvey(slug);
  if (!bundle) return [];
  const survey = bundle.survey;
  const publicKeys = new Set(
    survey.fields.filter((f) => (f.visibility ?? "public") === "public").map((f) => f.key)
  );
  const labelOf = new Map(survey.fields.map((f) => [f.key, f.label] as const));

  const { data: surveyRow, error: surveyError } = await supabase
    .from("surveys")
    .select("id")
    .eq("slug", slug)
    .single();
  if (surveyError || !surveyRow) throw surveyError ?? new Error("survey missing");

  const { data: responses, error: respError } = await supabase
    .from("survey_feed_public")
    .select("guest_key, attending, donated")
    .eq("survey_slug", slug)
    .order("updated_at", { ascending: false });
  if (respError) throw respError;
  const rows = (responses ?? []) as (ResponseRow & { guest_key: string })[];
  if (rows.length === 0) return [];

  // Answers for public fields only — visibility enforced here, never in UI.
  const { data: respIds } = await supabase
    .from("survey_responses")
    .select("id, guest_key")
    .eq("survey_id", (surveyRow as { id: string }).id)
    .eq("status", "submitted");
  const idByGuest = new Map(((respIds ?? []) as { id: string; guest_key: string }[]).map((r) => [r.guest_key, r.id]));
  const ids = [...idByGuest.values()];
  let answersByResponse = new Map<string, { key: string; value: unknown }[]>();
  if (ids.length > 0) {
    const { data: answers } = await supabase
      .from("survey_answers")
      .select("response_id, field_key, value")
      .in("response_id", ids);
    for (const a of ((answers ?? []) as AnswerRow[])) {
      if (!publicKeys.has(a.field_key)) continue;
      const list = answersByResponse.get(a.response_id) ?? [];
      list.push({ key: a.field_key, value: a.value });
      answersByResponse.set(a.response_id, list);
    }
  }

  return rows.map((r) => {
    const rid = idByGuest.get(r.guest_key);
    const ans = (rid ? answersByResponse.get(rid) : []) ?? [];
    const lines = ans
      .map((a) => ({ label: labelOf.get(a.key) ?? a.key, value: stringify(a.value) }))
      .filter((l) => l.value !== "");
    const note = ans.find((a) => a.key === "publicNote");
    return {
      guest: r.guest_key,
      attending: !!r.attending,
      lines,
      amount: Number(r.donated ?? 0),
      note: note && typeof note.value === "string" ? note.value : undefined,
    };
  });
}

/** Live raised total (completed donations) for a survey slug. */
export async function getLiveRaised(slug: string): Promise<number | null> {
  const { data, error } = await supabase
    .from("surveys")
    .select("id")
    .eq("slug", slug)
    .single();
  if (error || !data) return null;
  const { data: sums, error: sumError } = await supabase
    .from("survey_donations")
    .select("amount")
    .eq("survey_id", (data as { id: string }).id)
    .eq("status", "completed");
  if (sumError) return null;
  return ((sums ?? []) as { amount: number }[]).reduce((t, d) => t + Number(d.amount ?? 0), 0);
}

export function subscribeFeed(slug: string, onUpdate: () => void) {
  const channel = supabase
    .channel(`feed-${slug}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "survey_responses" }, onUpdate)
    .on("postgres_changes", { event: "*", schema: "public", table: "survey_answers" }, onUpdate)
    .on("postgres_changes", { event: "*", schema: "public", table: "survey_donations" }, onUpdate)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
