/**
 * Export jobs (server-rendered, on request only):
 *  card_png  — finished hero → 750×1050 orbital-plate PNG (overdrawn heroes blocked)
 *  issue_pdf — issue spine → title page + one plate page per entry (gaps blocked)
 *  bible_zip — whole bible as Markdown + manifest JSON (any member)
 * Artefacts land in the meymultiverse bucket under {workspaceId}/… and are
 * served back as signed URLs. A rendered card records the character's
 * updated_at; editing the hero afterwards makes the card stale.
 */
import { computeComposer, formatCalendarDate } from "@/lib/composer";
import { renderCardPng } from "@/lib/card-image";
import { buildIssuePdf, type PdfPage } from "@/lib/pdf";
import { buildZip } from "@/lib/zip";
import { jsonError, logActivity, membershipOf, roleAtLeast, serviceClient, sessionUser } from "@/lib/server";
import type { CalendarConfig } from "@/lib/board-types";

export const runtime = "nodejs";

type Row = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" ? v : "");

async function upload(workspaceId: string, path: string, bytes: Uint8Array, contentType: string) {
  const service = serviceClient();
  const full = `${workspaceId}/${path}`;
  const { error } = await service.storage.from("meymultiverse").upload(full, bytes, { contentType, upsert: true });
  if (error) throw new Error(error.message);
  const { data } = await service.storage.from("meymultiverse").createSignedUrl(full, 3600);
  return { path: full, url: data?.signedUrl ?? "" };
}

export async function GET(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  const workspaceId = new URL(request.url).searchParams.get("workspaceId") ?? "";
  if (!workspaceId) return jsonError(400, "Missing workspaceId.");
  const role = await membershipOf(supabase, user.id, workspaceId);
  if (!role) return jsonError(403, "Not a member of this workspace.");
  const { data: jobs } = await supabase
    .from("meymultiverse_jobs").select("*").eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false }).limit(30);
  const { data: cards } = await supabase
    .from("meymultiverse_cards").select("*").eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false }).limit(60);
  const urls: Record<string, string> = {};
  const paths = [...new Set([...(jobs ?? []), ...(cards ?? [])].map((j) => String(j.result_path || j.storage_path || "")).filter(Boolean))];
  if (paths.length) {
    const { data } = await serviceClient().storage.from("meymultiverse").createSignedUrls(paths, 3600);
    for (const item of data ?? []) if (item.signedUrl && item.path) urls[item.path] = item.signedUrl;
  }
  return Response.json({ jobs: jobs ?? [], cards: cards ?? [], urls });
}

export async function POST(request: Request) {
  const session = await sessionUser();
  if (!session) return jsonError(401, "Sign in required.");
  const { user, supabase } = session;
  let body: { kind?: string; workspaceId?: string; characterId?: string; issueId?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Expected JSON {kind, workspaceId}.");
  }
  const { kind, workspaceId } = body;
  if (!workspaceId || !["card_png", "issue_pdf", "bible_zip"].includes(kind ?? "")) {
    return jsonError(400, "kind and workspaceId are required.");
  }
  const role = await membershipOf(supabase, user.id, workspaceId);
  const minRole = kind === "bible_zip" ? "viewer" : "editor";
  if (!roleAtLeast(role, minRole as never)) {
    return jsonError(403, kind === "bible_zip" ? "Members can export the bible." : "Editors and owners render cards and issues.");
  }

  const service = serviceClient();
  const jobId = crypto.randomUUID();
  const insertJob = async (status: string, resultPath = "", error = "", params: Record<string, unknown> = {}) => {
    const { data } = await supabase.from("meymultiverse_jobs").insert({
      id: jobId, workspace_id: workspaceId, kind, params, status,
      result_path: resultPath, error, created_by: user.id,
    }).select().single();
    return data;
  };

  try {
    if (kind === "card_png") {
      if (!body.characterId) return jsonError(400, "characterId is required.");
      const [{ data: ws }, { data: ch }, { data: powers }, { data: grants }] = await Promise.all([
        supabase.from("meymultiverse_workspaces").select("*").eq("id", workspaceId).single(),
        supabase.from("meymultiverse_characters").select("*").eq("id", body.characterId).eq("workspace_id", workspaceId).single(),
        supabase.from("meymultiverse_powers").select("*").eq("workspace_id", workspaceId),
        supabase.from("meymultiverse_grants").select("*").eq("character_id", body.characterId).eq("workspace_id", workspaceId),
      ]);
      if (!ch || !ws) return jsonError(404, "Hero not found.");
      const { data: entry } = await supabase.from("meymultiverse_entries").select("*").eq("id", ch.entry_id).single();
      const totals = computeComposer(Number(ws.points_pool), powers ?? [], grants ?? []);
      if (totals.overdrawn) {
        return jsonError(422, `Blocked: ${s(entry?.title)} is ${totals.overage} PTS over pool.`, { overage: totals.overage });
      }
      if (!s(entry?.title).trim()) return jsonError(422, "Blocked: this hero has no name.");
      const png = await renderCardPng({
        workspaceName: s(ws.name),
        heroName: s(entry?.title) || "Unnamed hero",
        alias: s(ch.alias),
        statusFlag: s(ch.status_flag) || "active",
        totals,
        plate: `Plate · ${s(entry?.title) || "Hero"}`,
      }).arrayBuffer();
      const { path, url } = await upload(workspaceId, `${body.characterId}/card-${jobId}.png`, new Uint8Array(png), "image/png");
      await insertJob("done", path, "", { characterId: body.characterId });
      await service.from("meymultiverse_cards").insert({
        workspace_id: workspaceId, character_id: body.characterId, status: "rendered",
        rendered_character_updated_at: ch.updated_at, storage_path: path,
      });
      await logActivity(workspaceId, user, "rendered a hero card", s(entry?.title));
      return Response.json({ jobId, url, path });
    }

    if (kind === "issue_pdf") {
      if (!body.issueId) return jsonError(400, "issueId is required.");
      const [{ data: ws }, { data: issue }, { data: entries }, { data: characters }, { data: powers }, { data: grants }] = await Promise.all([
        supabase.from("meymultiverse_workspaces").select("*").eq("id", workspaceId).single(),
        supabase.from("meymultiverse_issues").select("*").eq("id", body.issueId).eq("workspace_id", workspaceId).single(),
        supabase.from("meymultiverse_entries").select("*").eq("workspace_id", workspaceId),
        supabase.from("meymultiverse_characters").select("*").eq("workspace_id", workspaceId),
        supabase.from("meymultiverse_powers").select("*").eq("workspace_id", workspaceId),
        supabase.from("meymultiverse_grants").select("*").eq("workspace_id", workspaceId),
      ]);
      if (!issue || !ws) return jsonError(404, "Issue not found.");
      const entryById = new Map((entries ?? []).map((e) => [e.id, e as Row]));
      const charByEntry = new Map((characters ?? []).map((c) => [c.entry_id, c as Row]));
      const spine: string[] = Array.isArray(issue.spine) ? issue.spine : [];
      const gaps = spine.map((id, i) => (entryById.has(id) ? null : i + 1)).filter(Boolean) as number[];
      if (gaps.length) return jsonError(422, `Blocked: page ${gaps.join(", ")} points at nothing.`, { gaps });
      const pages: PdfPage[] = [{
        plateLabel: `${s(ws.name)} — ISSUE`,
        heading: s(issue.title),
        subheading: `${spine.length} plate${spine.length === 1 ? "" : "s"}`,
        lines: spine.map((id, i) => `Plate ${i + 1} — ${s(entryById.get(id)?.title)}`),
        ticks: 0,
        footer: "MeyMultiverse bible export",
      }];
      spine.forEach((entryId, i) => {
        const entry = entryById.get(entryId);
        const ch = charByEntry.get(entryId);
        const totals = ch
          ? computeComposer(Number(ws.points_pool), powers ?? [], (grants ?? []).filter((g) => g.character_id === ch.id))
          : null;
        const lines: string[] = [];
        if (entry) lines.push(s(entry.body));
        if (ch) lines.push(`Alias: ${s(ch.alias) || "—"} · Status: ${s(ch.status_flag)}`);
        if (totals) for (const l of totals.lines) lines.push(`${l.powerName} — ${l.tierLabel} · +${l.cost} PTS`);
        if (totals) lines.push(`Pool ${totals.pool} PTS · Spent ${totals.spent} PTS · Remaining ${totals.remaining} PTS`);
        pages.push({
          plateLabel: `PLATE ${["I", "II", "III", "IV", "V", "VI", "VII", "VIII"][i] ?? i + 1} · ${s(ws.name).toUpperCase()}`,
          heading: s(entry?.title),
          subheading: s(ch?.alias),
          lines,
          ticks: totals ? totals.lines.reduce((n, l) => n + l.tierIndex + 1, 0) : 0,
          footer: totals ? `POOL ${totals.pool} PTS · SPENT ${totals.spent} PTS · REMAINING ${totals.remaining} PTS` : s(ws.name),
        });
      });
      const pdf = buildIssuePdf(pages);
      const { path, url } = await upload(workspaceId, `issues/${body.issueId}-${jobId}.pdf`, pdf, "application/pdf");
      await insertJob("done", path, "", { issueId: body.issueId });
      await logActivity(workspaceId, user, "exported an issue PDF", s(issue.title));
      return Response.json({ jobId, url, path, pages: pages.length });
    }

    // bible_zip
    const [{ data: ws }, { data: entries }, { data: events }, { data: relationships }, { data: powers }, { data: characters }, { data: grants }, { data: cal }, { data: places }, { data: planes }] = await Promise.all([
      supabase.from("meymultiverse_workspaces").select("*").eq("id", workspaceId).single(),
      supabase.from("meymultiverse_entries").select("*").eq("workspace_id", workspaceId).order("kind").order("title"),
      supabase.from("meymultiverse_events").select("*").eq("workspace_id", workspaceId),
      supabase.from("meymultiverse_relationships").select("*").eq("workspace_id", workspaceId),
      supabase.from("meymultiverse_powers").select("*").eq("workspace_id", workspaceId).order("name"),
      supabase.from("meymultiverse_characters").select("*").eq("workspace_id", workspaceId),
      supabase.from("meymultiverse_grants").select("*").eq("workspace_id", workspaceId),
      supabase.from("meymultiverse_calendar").select("*").eq("workspace_id", workspaceId).maybeSingle(),
      supabase.from("meymultiverse_places").select("*").eq("workspace_id", workspaceId),
      supabase.from("meymultiverse_planes").select("*").eq("workspace_id", workspaceId),
    ]);
    const config = (cal?.config ?? { eras: [], today: { era: 0, month: 0, day: 1 } }) as CalendarConfig;
    const entryById = new Map((entries ?? []).map((e) => [e.id, e as Row]));
    const zipEntries: { name: string; content: string }[] = [];
    const manifest = {
      workspace: s(ws?.name), points_pool: Number(ws?.points_pool ?? 0),
      exported_at: new Date().toISOString(),
      counts: {
        entries: (entries ?? []).length, events: (events ?? []).length,
        relationships: (relationships ?? []).length, powers: (powers ?? []).length,
        characters: (characters ?? []).length,
      },
      calendar: config,
    };
    zipEntries.push({ name: "manifest.json", content: JSON.stringify(manifest, null, 2) });
    zipEntries.push({ name: "calendar.json", content: JSON.stringify(config, null, 2) });
    for (const e of entries ?? []) {
      const er = e as Row;
      const rels = (relationships ?? []).filter((r) => r.from_entry_id === er.id || r.to_entry_id === er.id);
      const md = [
        `# ${s(er.title)}`,
        ``,
        `Kind: ${s(er.kind)} · Status: ${s(er.status)}`,
        ``,
        s(er.body),
        ``,
        ...(rels.length ? [`## Relationships`, ``, ...rels.map((r) => `- ${r.from_entry_id === er.id ? "→" : "←"} ${s(r.label)} — ${s(entryById.get((r.from_entry_id === er.id ? r.to_entry_id : r.from_entry_id) as string)?.title)}`), ``] : []),
      ].join("\n");
      zipEntries.push({ name: `entries/${s(er.kind)}/${s(er.id)}.md`, content: md });
    }
    const evLines = (events ?? []).map((ev) => {
      const entry = entryById.get(ev.entry_id);
      return `- ${formatCalendarDate(config, Number(ev.era_index), Number(ev.month_index), Number(ev.day))} — ${s(entry?.title)}`;
    });
    zipEntries.push({ name: "timeline.md", content: `# Timeline\n\n${evLines.join("\n")}\n` });
    const charById = new Map((characters ?? []).map((c) => [c.id, c as Row]));
    const powerById = new Map((powers ?? []).map((p) => [p.id, p as Row]));
    const powerLines = (powers ?? []).map((p) => {
      const tiers = (Array.isArray(p.tiers) ? p.tiers : []) as { label: string; cost: number }[];
      return `## ${s(p.name)}\n\n${s(p.description)}\n\n${tiers.map((t) => `- ${t.label} — ${t.cost} PTS`).join("\n")}\n`;
    });
    const grantLines = (grants ?? []).map((g) => {
      const ch = charById.get(g.character_id);
      const pw = powerById.get(g.power_id);
      const tiers = (Array.isArray(pw?.tiers) ? pw.tiers : []) as { label: string; cost: number }[];
      const tier = tiers[Number(g.tier_index)];
      return `- ${s(entryById.get(s(ch?.entry_id))?.title)} — ${s(pw?.name)} ${tier?.label ?? ""} (+${tier?.cost ?? 0} PTS)`;
    });
    zipEntries.push({ name: "powers.md", content: `# Powers\n\n${powerLines.join("\n")}\n## Grants\n\n${grantLines.join("\n")}\n` });
    zipEntries.push({
      name: "places.md",
      content: `# Places\n\n${(places ?? []).map((p) => {
        const plane = (planes ?? []).find((pl) => pl.id === p.plane_id);
        return `- ${s(entryById.get(p.entry_id)?.title)} — ${plane ? s(plane.name) : "no plane"}`;
      }).join("\n")}\n`,
    });
    const zip = buildZip(zipEntries);
    const { path, url } = await upload(workspaceId, `bible-${jobId}.zip`, zip, "application/zip");
    await insertJob("done", path, "", { files: zipEntries.length });
    await logActivity(workspaceId, user, "exported the bible bundle", s(ws?.name));
    return Response.json({ jobId, url, path, files: zipEntries.length });
  } catch (err) {
    await insertJob("failed", "", err instanceof Error ? err.message : "Export failed.");
    return jsonError(500, err instanceof Error ? err.message : "Export failed.");
  }
}
