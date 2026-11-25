import type { SupabaseClient } from "@supabase/supabase-js";

/** The seven cult ids, in canon order — the ticket code's cult key. */
export const TICKET_CULTS = [
  "cross",
  "illuminati",
  "masonry",
  "god",
  "way",
  "mandala",
  "void",
] as const;

export type TicketCult = (typeof TICKET_CULTS)[number];

/** Full brand name per cult — the code's prefix is this, uppercased. */
export const TICKET_CULT_NAME: Record<TicketCult, string> = {
  cross: "MeyCross",
  illuminati: "MeyIlluminati",
  masonry: "MeyMasonry",
  god: "MeyGod",
  way: "MeyWay",
  mandala: "MeyMandala",
  void: "MeyVoid",
};

export interface Ticket {
  code: string;
  cult: TicketCult;
}

export interface TicketBatch {
  batch: string;
  counts: Record<string, number>;
  total: number;
  created_at: string;
}

/** A 7-digit number, crypto-random. */
function randomDigits(): string {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return String(buf[0] % 10_000_000).padStart(7, "0");
}

/** `MEYILLUMINATI-4820193` — full cult name uppercase + `-` + 7 digits. */
export function mintRaffleCode(cultName: string): string {
  const key = cultName.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return `${key}-${randomDigits()}`;
}

/** Keep only positive integer counts for known cults. */
function cleanCounts(counts: Partial<Record<TicketCult, number>>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const cult of TICKET_CULTS) {
    const n = Math.max(0, Math.floor(Number(counts[cult] ?? 0)));
    if (n > 0) out[cult] = n;
  }
  return out;
}

/**
 * Register a bulk-print run: insert the batch, then mint + insert one ticket
 * per requested count. Returns the batch id and the exact codes that were
 * stored, so the print tool can render precisely what the ledger holds.
 */
export async function registerTicketBatch(
  client: SupabaseClient,
  counts: Partial<Record<TicketCult, number>>,
): Promise<{ batch: string; tickets: Ticket[] }> {
  const clean = cleanCounts(counts);
  const total = Object.values(clean).reduce((a, b) => a + b, 0);
  if (total === 0) throw new Error("registerTicketBatch: no tickets requested.");

  const batches = client.from("meycult_ticket_batches") as unknown as {
    insert(v: unknown): {
      select(cols: string): { single(): Promise<{ data: { batch: string } | null; error: { message: string } | null }> };
    };
  };
  const { data: batchRow, error: batchError } = await batches
    .insert({ counts: clean, total })
    .select("batch")
    .single();
  if (batchError || !batchRow) {
    throw new Error(`batch insert failed: ${batchError?.message ?? "unknown"}`);
  }
  const batch = batchRow.batch;

  const rows: { code: string; cult: TicketCult; batch: string }[] = [];
  const seen = new Set<string>();
  for (const [cult, n] of Object.entries(clean)) {
    const name = TICKET_CULT_NAME[cult as TicketCult];
    for (let made = 0; made < n; ) {
      const code = mintRaffleCode(name);
      if (seen.has(code)) continue;
      seen.add(code);
      rows.push({ code, cult: cult as TicketCult, batch });
      made++;
    }
  }

  const ticketsTable = client.from("meycult_tickets") as unknown as {
    insert(v: unknown): Promise<{ error: { message: string } | null }>;
  };
  const { error: ticketError } = await ticketsTable.insert(rows);
  if (ticketError) throw new Error(`ticket insert failed: ${ticketError.message}`);

  return { batch, tickets: rows.map((r) => ({ code: r.code, cult: r.cult })) };
}

/** List print batches, newest first (audit). */
export async function listTicketBatches(client: SupabaseClient): Promise<TicketBatch[]> {
  const { data } = await client
    .from("meycult_ticket_batches")
    .select("batch, counts, total, created_at")
    .order("created_at", { ascending: false });
  return (data ?? []) as TicketBatch[];
}
