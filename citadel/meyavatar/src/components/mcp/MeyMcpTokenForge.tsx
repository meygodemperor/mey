/**
 * The token forge — the no-browser way to connect an agent. Mint a personal
 * access token, see it exactly once with a copy button, and hand it to
 * OpenCode as a header credential. Client island: the fetch and the one-time
 * display are the only stateful bits.
 */
"use client";

import { useState } from "react";

export default function MeyMcpTokenForge() {
  const [token, setToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mint = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/mcp/personal", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "" }),
      });
      if (!res.ok) throw new Error(res.status === 401 ? "Sign in first." : "Minting failed.");
      const data = (await res.json()) as { token: string; expiresAt: string };
      setToken(data.token);
      setExpiresAt(data.expiresAt);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Minting failed.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!token) return;
    await navigator.clipboard.writeText(token).catch(() => {});
    setCopied(true);
  };

  return (
    <div className="grid content-start gap-2">
      {token === null ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={mint}
            disabled={busy}
            className="rounded-md bg-av-accent px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? "Minting…" : "Mint a personal token"}
          </button>
          <span className="text-xs opacity-60">No browser dance — the token goes straight into OpenCode as a header.</span>
        </div>
      ) : (
        <>
          <p className="text-sm font-bold">Your token — shown once, copied nowhere.</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-md border border-av-line bg-card px-3 py-2 font-mono text-xs">
              {token}
            </code>
            <button
              type="button"
              onClick={copy}
              className="rounded-md border border-av-line px-4 py-2 text-sm font-bold"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
          <p className="text-xs opacity-70">
            Expires {expiresAt ? new Date(expiresAt).toLocaleDateString("en-ZA") : ""}. In OpenCode, set your
            <code className="mx-1 font-mono">MEY_MCP_TOKEN</code> env to it — the server entry below already expects it.
            Revoke any time from this seat.
          </p>
        </>
      )}
      {error && <p className="text-sm font-bold text-av-accent-ink">{error}</p>}
    </div>
  );
}
