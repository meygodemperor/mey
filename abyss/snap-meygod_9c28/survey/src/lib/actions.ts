"use server";

import type { SurveyAnswers } from "@meygod/core";
import { getSurvey } from "@/surveys/registry";
import { supabaseServer } from "@/lib/supabase/server";

async function surveyId(slug: string): Promise<string> {
  const db = supabaseServer();
  const { data, error } = await db.from("surveys").select("id").eq("slug", slug).single();
  if (error || !data) throw new Error("survey missing — run the migration");
  return (data as { id: string }).id;
}

/** Gate: record identity + attending (upsert by guest, one row each). */
export async function recordGate(slug: string, guest: string, attending: "yes" | "no") {
  const bundle = getSurvey(slug);
  if (!bundle || !bundle.survey.roster.includes(guest)) throw new Error("unknown hero");
  const id = await surveyId(slug);
  const db = supabaseServer();
  const { data, error } = await db
    .from("survey_responses")
    .upsert(
      { survey_id: id, guest_key: guest, attending: attending === "yes", status: "draft" },
      { onConflict: "survey_id,guest_key" }
    )
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return { responseId: (data as { id: string }).id };
}

/** Finish: write every answer (validated against the field registry) + submit. */
export async function submitSurvey(slug: string, guest: string, answers: SurveyAnswers) {
  const bundle = getSurvey(slug);
  if (!bundle) throw new Error("unknown survey");
  const id = await surveyId(slug);
  const known = new Map(bundle.survey.fields.map((f) => [f.key, f]));
  const rows = Object.entries(answers)
    .filter(([k, v]) => known.has(k) && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0))
    .map(([k, v]) => ({ field_key: k, value: v as never }));

  const db = supabaseServer();
  const { data: resp, error: respError } = await db
    .from("survey_responses")
    .upsert({ survey_id: id, guest_key: guest, status: "submitted" }, { onConflict: "survey_id,guest_key" })
    .select("id")
    .single();
  if (respError) throw new Error(respError.message);
  const responseId = (resp as { id: string }).id;

  if (rows.length > 0) {
    const { error: ansError } = await db
      .from("survey_answers")
      .upsert(
        rows.map((r) => ({ response_id: responseId, ...r })),
        { onConflict: "response_id,field_key" }
      );
    if (ansError) throw new Error(ansError.message);
  }
  return { responseId };
}
