import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSurvey } from "@/surveys/registry";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false, follow: false } };

// Unlinked organizer view. Private by obscurity — no nav links here.
function stringify(value: unknown): string {
  if (value === undefined || value === null) return "—";
  if (Array.isArray(value)) return value.length > 0 ? value.map(String).join(", ") : "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value) || "—";
}

export default async function Dashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const bundle = getSurvey(slug);
  if (!bundle) notFound();
  const survey = bundle.survey;

  // Live-first, mock fallback (pre-migration dev).
  let rows: { guest: string; attending: boolean | null; answers: Record<string, unknown> }[] | null = null;
  let live = false;
  try {
    const db = supabaseServer();
    const { data: srow } = await db.from("surveys").select("id").eq("slug", slug).single();
    if (srow) {
      const sid = (srow as { id: string }).id;
      const { data: resps } = await db
        .from("survey_responses")
        .select("id, guest_key, attending")
        .eq("survey_id", sid)
        .order("updated_at", { ascending: false });
      const list = ((resps ?? []) as { id: string; guest_key: string; attending: boolean | null }[]);
      const ids = list.map((r) => r.id);
      const ansByResp = new Map<string, Record<string, unknown>>();
      if (ids.length > 0) {
        const { data: ans } = await db.from("survey_answers").select("response_id, field_key, value").in("response_id", ids);
        for (const a of ((ans ?? []) as { response_id: string; field_key: string; value: unknown }[])) {
          const m = ansByResp.get(a.response_id) ?? {};
          m[a.field_key] = a.value;
          ansByResp.set(a.response_id, m);
        }
      }
      rows = list.map((r) => ({ guest: r.guest_key, attending: r.attending, answers: ansByResp.get(r.id) ?? {} }));
      live = true;
    }
  } catch {
    /* mocks stand in */
  }
  if (!rows) {
    rows = bundle.feed.map((m) => ({
      guest: m.guest,
      attending: m.attending,
      answers: {
        arrival: m.arrival,
        plusNames: m.plusNames ?? [],
        leader: m.leaderWilling,
        bars: m.bars,
        giftNote: m.note,
      },
    }));
  }

  const fields = survey.fields;
  const yes = rows.filter((r) => r.attending).length;

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-5 py-16">
      <p className="text-center text-[10px] uppercase tracking-[0.35em] text-accent border border-accent/40 rounded-full px-4 py-2 max-w-md mx-auto">
        Private — contains avoid lists. Do not screenshare.
      </p>
      <h1 className="section-title text-center mt-6">Transport dashboard</h1>
      <p className="section-subtitle">
        {rows.length} answered · {yes} yes · {live ? "live" : "mock data — run the migration for live answers"}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {bundle.cars.map((c) => (
          <div key={c.name} className="rounded-2xl border border-line bg-black/30 p-5">
            <h2 className="font-heading uppercase tracking-[0.15em]">{c.name}</h2>
            <p className="text-xs text-text-muted mt-1">Leader: {c.leader}</p>
            <p className={`text-[10px] uppercase tracking-[0.25em] mt-1 ${c.chaperone ? "text-accent" : "text-warning"}`}>
              chaperone {c.chaperone ? "✓" : "!"}
            </p>
            <ul className="mt-3 flex flex-col gap-1">
              {c.members.map((m) => (
                <li key={m} className="text-sm rounded-lg border border-line bg-black/20 px-3 py-1.5">{m}</li>
              ))}
            </ul>
            <p className="text-[10px] font-mono text-text-muted mt-2 tabular-nums">{c.members.length}/4</p>
          </div>
        ))}
      </div>

      <h2 className="section-title mt-12" style={{ fontSize: "1.25rem" }}>Roster (full answers)</h2>
      <div className="rounded-2xl border border-line bg-black/30 overflow-x-auto mt-4">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-[0.2em] text-text-muted border-b border-line">
              <th className="px-4 py-3">Hero</th>
              <th className="px-4 py-3">In?</th>
              {fields.map((f) => (
                <th key={f.key} className="px-4 py-3">
                  {f.label}
                  {f.visibility === "private" ? " 🔒" : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.guest} className="border-b border-line/50 last:border-0">
                <td className="px-4 py-3 font-heading uppercase tracking-[0.12em]">{r.guest}</td>
                <td className="px-4 py-3">{r.attending === null ? "—" : r.attending ? "Yes" : "No"}</td>
                {fields.map((f) => (
                  <td key={f.key} className="px-4 py-3 text-text-muted text-xs max-w-[220px]">
                    {stringify(r.answers[f.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-text-muted mt-4">
        🔒 columns are organizer-only — never published to the public feed.
        TODO: conflict flags (AVOID CLASH, WANT SPLIT, NO CHAPERONE).
      </p>
    </main>
  );
}
