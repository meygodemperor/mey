/** Tiny client-safe POST helper for the ops forms. */
export async function postJson<T = Record<string, unknown>>(
  url: string,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; data: T | null; error: string | null }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, data: null, error: String(json.error ?? `request failed (${res.status})`) };
    return { ok: true, data: json as T, error: null };
  } catch {
    return { ok: false, data: null, error: "offline — could not reach the depot server" };
  }
}

export const inputStyle = {
  borderColor: "var(--mey-line-strong)",
  background: "var(--mey-surface)",
  color: "var(--mey-text)",
  borderRadius: "0.375rem",
} as const;
