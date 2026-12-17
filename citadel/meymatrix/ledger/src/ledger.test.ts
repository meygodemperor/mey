/**
 * Ledger tests — run: `node --test src/*.test.ts`
 * Hash determinism, chain verification/tamper detection, CSV escaping.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { computeEntryHash, sha256Hex, toCsv, toJsonExport, verifyChain } from "./ledger.ts";
import type { LedgerEntry } from "./types.ts";

/** Build a properly sealed chain: each entry hash covers its prevHash link. */
async function chain(labels: string[]): Promise<LedgerEntry[]> {
  const entries: LedgerEntry[] = [];
  let prevHash: string | null = null;
  for (let i = 0; i < labels.length; i += 1) {
    const draft: Omit<LedgerEntry, "hash"> = {
      id: `entry-${i + 1}`,
      scope: "global",
      kind: "decision",
      label: labels[i],
      createdAtISO: `2026-12-1${i + 1}T10:00:00.000Z`,
      prevHash,
    };
    const hash = await computeEntryHash(draft);
    entries.push({ ...draft, hash });
    prevHash = hash;
  }
  return entries;
}

test("ledger: entry hashing is deterministic and content-sensitive", async () => {
  const entries = await chain(["First"]);
  const again = await computeEntryHash(entries[0]);
  assert.equal(again, entries[0].hash);
  assert.match(again, /^[0-9a-f]{64}$/);

  const relabelled = await computeEntryHash({ ...entries[0], label: "Different" });
  assert.notEqual(relabelled, again);
});

test("ledger: sha256Hex matches the known empty-string vector", async () => {
  assert.equal(
    await sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  );
});

test("ledger: a sealed chain verifies; an empty chain verifies vacuously", async () => {
  const entries = await chain(["One", "Two", "Three"]);
  assert.deepEqual(await verifyChain(entries), { ok: true, firstBadIndex: -1 });
  assert.deepEqual(await verifyChain([]), { ok: true, firstBadIndex: -1 });
});

test("ledger: tampering with an entry body is detected at its index", async () => {
  const entries = await chain(["One", "Two", "Three"]);
  entries[1] = { ...entries[1], label: "Quietly rewritten" };
  const result = await verifyChain(entries);
  assert.equal(result.ok, false);
  assert.equal(result.firstBadIndex, 1);
});

test("ledger: a broken prevHash link is detected even with a self-consistent hash", async () => {
  const entries = await chain(["One", "Two"]);
  const draft: Omit<LedgerEntry, "hash"> = { ...entries[1], prevHash: "0".repeat(64) };
  entries[1] = { ...draft, hash: await computeEntryHash(draft) };
  const result = await verifyChain(entries);
  assert.equal(result.ok, false);
  assert.equal(result.firstBadIndex, 1);
});

test("ledger: an unsealed entry (no hash) is bad at its own index", async () => {
  const entries = await chain(["One", "Two"]);
  const { hash: _hash, ...unsealed } = entries[1];
  entries[1] = unsealed;
  const result = await verifyChain(entries);
  assert.equal(result.ok, false);
  assert.equal(result.firstBadIndex, 1);
});

test("ledger: CSV quotes and escapes commas, quotes, and line breaks", async () => {
  const entries = await chain(['Need "help", urgently\nnow']);
  entries[0] = { ...entries[0], refId: "ref,with,commas" };
  const csv = toCsv(entries);
  const lines = csv.split("\n");
  assert.equal(lines[0], "id,scope,kind,label,refId,createdAtISO,hash");
  assert.match(csv, /"Need ""help"", urgently\nnow"/);
  assert.match(csv, /"ref,with,commas"/);
  assert.ok(csv.endsWith("\n"));
});

test("ledger: CSV leaves plain fields bare and missing optionals empty", async () => {
  const entries = await chain(["Plain label"]);
  const csv = toCsv(entries);
  assert.match(csv, /^entry-1,global,decision,Plain label,,2026-12-11T10:00:00\.000Z,[0-9a-f]{64}$/m);
  assert.equal(toCsv([]), "id,scope,kind,label,refId,createdAtISO,hash\n");
});

test("ledger: JSON export round-trips the entries", async () => {
  const entries = await chain(["One", "Two"]);
  const parsed = JSON.parse(toJsonExport(entries)) as LedgerEntry[];
  assert.deepEqual(parsed, entries);
});
