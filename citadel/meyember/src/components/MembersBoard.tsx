"use client";

import { useMemo, useState } from "react";
import { MeyCard, MeyInput, MeyLabel, MeyTag } from "@meymatrix/ui";
import type { Member } from "@/lib/format";

interface Props {
  members: Member[];
  bayName: Record<string, string>;
}

/**
 * MembersBoard — Water seat. The directory is read live from
 * meyember_members; the search box filters by name, trade, skill or
 * home bay in the browser.
 */
export default function MembersBoard({ members, bayName }: Props) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [m.name, m.trade, m.skills, m.home_bay ? bayName[m.home_bay] ?? "" : ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [query, members, bayName]);

  return (
    <div className="grid gap-5">
      <MeyCard className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid min-w-64 flex-1 gap-1.5 sm:max-w-md">
            <MeyLabel htmlFor="ember-member-search">Search the directory</MeyLabel>
            <MeyInput
              id="ember-member-search"
              type="search"
              placeholder="Try “welder”, “kiln” or a name…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <p className="pb-1 font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            {filtered.length} of {members.length} members
          </p>
        </div>
      </MeyCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((m) => (
          <MeyCard key={m.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-heading text-xl leading-tight font-semibold">{m.name}</h2>
              <MeyTag variant="outline">{m.home_bay ? bayName[m.home_bay] ?? m.home_bay : "No home bay"}</MeyTag>
            </div>
            <p className="mt-1 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
              {m.trade || "Member"}
            </p>
            <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>{m.bio}</p>
            <div className="mt-4 grid gap-1 border-t pt-3" style={{ borderColor: "var(--mey-line)" }}>
              <p className="text-sm">
                <span style={{ color: "var(--mey-text-muted)" }}>Skills: </span>{m.skills || "—"}
              </p>
              <p className="font-mono text-xs tracking-[0.08em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                {m.tools_owned} tools owned · member since{" "}
                {new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short", year: "numeric" }).format(
                  new Date(`${m.joined_on}T12:00:00+02:00`),
                )}
              </p>
            </div>
          </MeyCard>
        ))}
      </div>
      {!filtered.length && (
        <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Nobody matches “{query}”. Try a trade — “welder”, “potter”, “soldering”.
        </p>
      )}
    </div>
  );
}
