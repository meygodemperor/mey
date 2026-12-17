/**
 * GDACS CAP feed client (server-only).
 *
 * Verified live 2026-12-17: GET https://gdacs.org/xml/gdacs_cap.xml answers
 * 200 keyless, RSS 2.0 + CAP 1.2, ~6.5 MB. Each <item> carries a <guid>,
 * <geo:lat>/<geo:long>, <pubDate>, and a <cap:alert> whose <cap:info>
 * parameters include eventtype, alertlevel (Green/Orange/Red), country,
 * headline, web and severity. Items embed huge <cap:polygon> rings, so we
 * strip polygons and parse only the first 40 items — plenty for a
 * coordinator triage queue. Candidates are NEVER public incidents until a
 * coordinator accepts one (the /api/gdacs/decide door).
 */
export const GDACS_URL = "https://gdacs.org/xml/gdacs_cap.xml";
const MAX_ITEMS = 40;

export interface GdacsCandidateRow {
  guid: string;
  event_type: string;
  alert_level: string;
  title: string;
  description: string;
  area_name: string;
  lat: number | null;
  lng: number | null;
  country: string;
  event_at: string | null;
  link: string;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .trim();
}

function pick(item: string, re: RegExp): string {
  const m = item.match(re);
  return m ? decodeEntities(m[1]) : "";
}

/** CAP parameter lookup: <cap:valueName>X</cap:valueName><cap:value>Y</cap:value> */
function capParam(item: string, name: string): string {
  const re = new RegExp(
    `<cap:valueName>${name}</cap:valueName>\\s*<cap:value>([^<]*)</cap:value>`,
  );
  return pick(item, re);
}

export function parseGdacsXml(xml: string): GdacsCandidateRow[] {
  const items = xml.split("<item>").slice(1, MAX_ITEMS + 1);
  const rows: GdacsCandidateRow[] = [];
  for (const item of items) {
    const clean = item.replace(/<cap:polygon>[\s\S]*?<\/cap:polygon>/g, "");
    const guid = pick(clean, /<guid[^>]*>([^<]+)<\/guid>/);
    if (!guid) continue;
    const latRaw = pick(clean, /<geo:lat>([^<]+)<\/geo:lat>/);
    const lngRaw = pick(clean, /<geo:long>([^<]+)<\/geo:long>/);
    const sent = pick(clean, /<cap:sent>([^<]+)<\/cap:sent>/);
    const pub = pick(clean, /<pubDate>([^<]+)<\/pubDate>/);
    const eventAt = sent || pub;
    const level = capParam(clean, "alertlevel");
    rows.push({
      guid,
      event_type: capParam(clean, "eventtype") || pick(clean, /<cap:event>([^<]+)<\/cap:event>/),
      alert_level: ["Green", "Orange", "Red"].includes(level) ? level : "",
      title: pick(clean, /<cap:headline>([^<]+)<\/cap:headline>/) || pick(clean, /<title>([^<]+)<\/title>/),
      description: pick(clean, /<cap:description>([^<]+)<\/cap:description>/),
      area_name: capParam(clean, "country"),
      lat: latRaw ? Number(latRaw) : null,
      lng: lngRaw ? Number(lngRaw) : null,
      country: capParam(clean, "country"),
      event_at: eventAt && !Number.isNaN(Date.parse(eventAt)) ? new Date(eventAt).toISOString() : null,
      link: capParam(clean, "web") || pick(clean, /<link>([^<]+)<\/link>/),
    });
  }
  return rows;
}

export async function fetchGdacsCandidates(): Promise<GdacsCandidateRow[]> {
  const res = await fetch(GDACS_URL, {
    headers: { "user-agent": "MeySaviour/0.1 (disaster-aid triage; CC BY 4.0 GDACS)" },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`GDACS answered ${res.status}`);
  // Early-stop streaming: the feed is ~6.5 MB served slowly (~100 KB/s),
  // but items are newest-first, so the candidate window we parse (first
  // 40) lives in the first ~1-2 MB. Stop reading once we hold them.
  if (!res.body) return parseGdacsXml(await res.text());
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let xml = "";
  let itemsSeen = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    xml += decoder.decode(value, { stream: true });
    itemsSeen = xml.split("<item>").length - 1;
    if (itemsSeen >= MAX_ITEMS + 1 || xml.length > 2_500_000) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return parseGdacsXml(xml);
}

/** Map a GDACS event type onto an incident kind at acceptance time. */
export function gdacsKind(eventType: string): string {
  switch (eventType) {
    case "Earthquake":
      return "earthquake";
    case "Flood":
      return "flood";
    case "TropicalCyclone":
      return "storm";
    case "Wildfire":
      return "fire";
    case "Volcano":
      return "other";
    default:
      return "other";
  }
}

export function gdacsSeverity(alertLevel: string): number {
  if (alertLevel === "Red") return 5;
  if (alertLevel === "Orange") return 3;
  return 1;
}
