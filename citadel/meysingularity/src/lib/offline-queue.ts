/**
 * Offline log capture — lab entries (runs, journal turns, scores)
 * recorded while offline queue in localStorage and flush through the
 * same /api/lab route when connectivity returns. The server stamps
 * authorship at flush time from the session; nothing is ever posted
 * anonymously, and a queued entry is visibly marked until it lands.
 * Client-safe: no server imports.
 */

const KEY = "meysingularity-offline-log-v1";

export interface QueuedEntry {
  id: string;
  queuedAt: string;
  label: string;
  payload: Record<string, unknown>;
}

export function loadQueue(): QueuedEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as QueuedEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveQueue(entries: QueuedEntry[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // storage full/blocked: the entry is lost rather than crashing the form
  }
}

export function enqueue(label: string, payload: Record<string, unknown>): QueuedEntry {
  const entry: QueuedEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
    label,
    payload,
  };
  saveQueue([...loadQueue(), entry]);
  return entry;
}

/** Post one lab action; throws on network failure so callers can queue. */
export async function postLab(payload: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("/api/lab", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`);
  return { ok: true };
}

/** Flush queued entries in order; stops at the first failure so order
 *  is preserved. Returns how many landed. */
export async function flushQueue(): Promise<number> {
  let landed = 0;
  const queue = loadQueue();
  if (queue.length === 0 || typeof navigator !== "undefined" && !navigator.onLine) return 0;
  const remaining: QueuedEntry[] = [];
  for (const entry of queue) {
    if (remaining.length > 0) {
      remaining.push(entry);
      continue;
    }
    try {
      await postLab(entry.payload);
      landed += 1;
    } catch {
      remaining.push(entry);
    }
  }
  saveQueue(remaining);
  return landed;
}
