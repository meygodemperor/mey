import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { parseExport, ParseError } from "@/lib/matrix";

/**
 * POST /api/imports/parse { importId } — the parse job.
 *
 * Downloads the queued file from storage, parses it with the honest
 * CSV/JSON parser (src/lib/matrix.ts), and inserts session rows.
 * client_session_id is derived deterministically from file+row, so
 * re-running the job inserts nothing twice: duplicates are counted
 * in rows_skipped with their reason. The import row records the
 * detected format, recognised/ignored columns, and any failure.
 */
export async function POST(request: NextRequest) {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const importId = String(body.importId ?? "");
  if (!importId) return NextResponse.json({ error: "importId required" }, { status: 400 });

  const { data: imp, error: impErr } = await client
    .from("meymatrix_imports")
    .select("*")
    .eq("id", importId)
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (impErr || !imp) return NextResponse.json({ error: "import not found" }, { status: 404 });
  if (imp.status === "done") {
    return NextResponse.json({
      alreadyParsed: true,
      import: imp,
      note: "This import already parsed; re-running inserts nothing (client_session_id dedupe).",
    });
  }
  if (!imp.storage_path) {
    return NextResponse.json({ error: "import has no stored file" }, { status: 400 });
  }

  await client
    .from("meymatrix_imports")
    .update({ status: "parsing", error: null })
    .eq("id", importId);

  const fail = async (message: string) => {
    await client
      .from("meymatrix_imports")
      .update({ status: "failed", error: message, parsed_at: new Date().toISOString() })
      .eq("id", importId);
    return NextResponse.json({ error: message, importId }, { status: 400 });
  };

  const { data: blob, error: dlErr } = await client.storage
    .from("meymatrix-imports")
    .download(imp.storage_path as string);
  if (dlErr || !blob) return fail(`could not read the stored file: ${dlErr?.message ?? "unknown"}`);

  const text = await blob.text();
  let result;
  try {
    result = parseExport(text, imp.file_name as string);
  } catch (e) {
    return fail(e instanceof ParseError ? e.message : "parser failed on this file");
  }

  const { data: skillRows } = await client.from("meymatrix_skills").select("id,slug");
  const skillBySlug = new Map((skillRows ?? []).map((s) => [s.slug as string, s.id as string]));

  let inserted = 0;
  const skipReasons: string[] = result.skipped.map((s) => `row ${s.row}: ${s.reason}`);
  const nowIso = new Date().toISOString();
  for (const row of result.rows) {
    const { error } = await client.from("meymatrix_sessions").insert({
      user_id: data.user.id,
      import_id: importId,
      client_session_id: row.clientSessionId,
      scenario_slug: row.scenarioSlug,
      skill_id: row.skillSlug ? (skillBySlug.get(row.skillSlug) ?? null) : null,
      duration_sec: row.durationSec,
      score: row.score,
      heart_rate_avg: row.heartRateAvg,
      heart_rate_max: row.heartRateMax,
      attempts: row.attempts,
      source: "import",
      played_at: row.playedAt ?? nowIso,
      raw: row.raw,
    });
    if (error) {
      skipReasons.push(
        error.code === "23505"
          ? `row ${row.clientSessionId}: duplicate (already imported)`
          : `row ${row.scenarioSlug}: ${error.message}`,
      );
      continue;
    }
    inserted++;
  }

  const skippedCount = result.rowsTotal - inserted;
  const { data: done } = await client
    .from("meymatrix_imports")
    .update({
      status: "done",
      format: result.format,
      rows_total: result.rowsTotal,
      rows_ok: inserted,
      rows_skipped: skippedCount,
      error:
        skipReasons.length || result.columnsIgnored.length
          ? [
              ...skipReasons.slice(0, 12),
              ...(result.columnsIgnored.length
                ? [`ignored columns: ${result.columnsIgnored.join(", ")}`]
                : []),
            ].join("; ")
          : null,
      parsed_at: nowIso,
    })
    .eq("id", importId)
    .select("*")
    .single();

  return NextResponse.json({
    import: done,
    format: result.format,
    inserted,
    skipped: skippedCount,
    columnsUsed: result.columnsUsed,
    columnsIgnored: result.columnsIgnored,
    skipReasons: skipReasons.slice(0, 12),
  });
}
