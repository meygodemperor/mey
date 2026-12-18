"use client";

/**
 * Hero seat — Sheet (identity + derived totals), Powers (buying tiers
 * from the Academy menu against the pool), People (relationships).
 * Overspend is stopped in the seat with the exact overage; the route
 * handler re-derives and refuses too.
 */
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { useBible, type Bible } from "@/lib/use-bible";
import { computeComposer, overageIf } from "@/lib/composer";
import { charactersStore, entriesStore, grantsStore, kickFlush, relationshipsStore, nowIso, newId } from "@/lib/stores";
import { createCharacter, removeRow, setGrant } from "@/lib/write-helpers";
import { AreaField, SelectField, TextField } from "@/components/Fields";
import { EmptyPlate, PlateLabel, SeatHeader, StatColumns } from "@/components/Plate";

function useSelectedHero(bible: Bible) {
  const [paramId, setParamId] = useState<string | null>(null);
  useEffect(() => {
    setParamId(new URLSearchParams(window.location.search).get("hero"));
  }, []);
  const character = useMemo(() => {
    const byParam = paramId ? bible.characters.find((c) => c.id === paramId) : undefined;
    return byParam ?? bible.characters[0] ?? null;
  }, [bible.characters, paramId]);
  return { character, paramId };
}

function Gate({ bible, children }: { bible: Bible; children: React.ReactNode }) {
  if (!bible.ready) return <EmptyPlate title="Reading the chart…">Your bible is loading from this device.</EmptyPlate>;
  if (!bible.workspaceId) {
    return (
      <EmptyPlate title="Name your workspace first">
        <a className="mm-link" href="/dashboard">Go to the chart desk</a> — name your world, then build your first hero.
      </EmptyPlate>
    );
  }
  return <>{children}</>;
}

function HeroPicker({ bible, character }: { bible: Bible; character: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  if (!bible.characters.length) return null;
  return (
    <SelectField
      id="hero-pick"
      label="Hero"
      value={character ?? ""}
      onChange={(v) => router.push(`${pathname}?hero=${encodeURIComponent(v)}`)}
    >
      {bible.characters.map((c) => (
        <option key={c.id} value={c.id}>{bible.entryById.get(c.entry_id)?.title ?? "Unnamed hero"}</option>
      ))}
    </SelectField>
  );
}

function TotalsPlate({ bible, characterId }: { bible: Bible; characterId: string }) {
  const t = bible.totalsFor(characterId);
  return (
    <div className="mm-plate">
      <PlateLabel folio="Derived">Points, worked out for you</PlateLabel>
      <StatColumns stats={[
        ["Pool", `${t.pool} PTS`],
        ["Spent", `${t.spent} PTS`],
        ["Remaining", `${t.remaining} PTS`],
      ]} />
      {t.lines.length ? (
        <ul style={{ margin: ".8rem 0 0", paddingLeft: "1.1rem" }}>
          {t.lines.map((l) => (
            <li key={l.powerId} className="mm-rowline">
              <span>{l.powerName} — {l.tierLabel}</span>
              <span className="mm-nums mm-muted">+{l.cost} PTS</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mm-muted" style={{ marginBottom: 0 }}>No powers bought yet — the Powers plate spends the pool.</p>
      )}
    </div>
  );
}

export function HeroSheetPage() {
  const bible = useBible();
  const { character } = useSelectedHero(bible);
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [status, setStatus] = useState("active");
  const [notes, setNotes] = useState("");
  const [body, setBody] = useState("");
  const [diedEra, setDiedEra] = useState(0);
  const [diedMonth, setDiedMonth] = useState(0);
  const [diedDay, setDiedDay] = useState(1);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Create-hero form
  const [newName, setNewName] = useState("");
  const [newAlias, setNewAlias] = useState("");
  const [newNotes, setNewNotes] = useState("");

  const entry = character ? bible.entryById.get(character.entry_id) : undefined;
  useEffect(() => {
    if (!character) return;
    setName(entry?.title ?? "");
    setAlias(character.alias);
    setStatus(character.status_flag);
    setNotes(character.notes);
    setBody(entry?.body ?? "");
    setDiedEra(character.died_era ?? 0);
    setDiedMonth(character.died_month ?? 0);
    setDiedDay(character.died_day ?? 1);
    setSaved(null);
    setConfirmDelete(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [character?.id]);

  async function saveIdentity(e: React.FormEvent) {
    e.preventDefault();
    if (!character || !entry) return;
    const now = nowIso();
    await entriesStore.write({ ...entry, title: name.trim() || entry.title, body, updated_at: now });
    await charactersStore.write({
      ...character,
      alias,
      status_flag: status,
      notes,
      died_era: status === "dead" ? diedEra : null,
      died_month: status === "dead" ? diedMonth : null,
      died_day: status === "dead" ? diedDay : null,
      updated_at: now,
    });
    kickFlush();
    setSaved("Saved on this device — syncing to the workspace.");
  }

  async function createHero(e: React.FormEvent) {
    e.preventDefault();
    if (!bible.workspaceId || !newName.trim()) return;
    const ch = await createCharacter(bible.workspaceId, { title: newName.trim(), alias: newAlias.trim(), notes: newNotes.trim(), body: newNotes.trim() });
    setNewName(""); setNewAlias(""); setNewNotes("");
    window.location.search = `?hero=${ch.id}`;
  }

  async function deleteHero() {
    if (!character || !bible.workspaceId) return;
    for (const g of bible.grantsFor(character.id)) await grantsStore.remove(g.id);
    await charactersStore.remove(character.id);
    await entriesStore.remove(character.entry_id);
    kickFlush();
    setConfirmDelete(false);
    window.location.search = "";
  }

  const eras = bible.calendar.eras;

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Sun · Hero — Sheet" title="Hero sheet">
        Who they are. The numbers beside them are always worked out — never typed twice.
      </SeatHeader>
      <Gate bible={bible}>
        <div className="mm-plate">
          <PlateLabel folio="Plate I">Roster · {bible.characters.length}</PlateLabel>
          {bible.characters.length ? (
            <div className="mm-actions">
              {bible.characters.map((c) => {
                const t = bible.totalsFor(c.id);
                return (
                  <a key={c.id} href={`?hero=${c.id}`} className="mm-link" style={{ fontWeight: c.id === character?.id ? 700 : 400 }}>
                    <span className="mm-name">{bible.entryById.get(c.entry_id)?.title}</span>{" "}
                    <span className="mm-nums mm-muted">{t.spent}/{t.pool} PTS{c.finished ? " · finished" : ""}</span>
                  </a>
                );
              })}
            </div>
          ) : (
            <p className="mm-muted" style={{ marginBottom: 0 }}>No heroes on the bench yet. The form in Plate III plots your first.</p>
          )}
        </div>

        {character && entry ? (
          <>
            <HeroPicker bible={bible} character={character.id} />
            <form onSubmit={saveIdentity} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
              <PlateLabel folio="Plate II">Identity — {entry.title}</PlateLabel>
              <div className="mm-form-grid cols-2">
                <TextField id="hero-name" label="Name" value={name} onChange={setName} disabled={!bible.canEdit} />
                <TextField id="hero-alias" label="Alias / title" value={alias} onChange={setAlias} placeholder="The Harbour Ferryman" disabled={!bible.canEdit} />
                <SelectField id="hero-status" label="Status" value={status} onChange={setStatus} disabled={!bible.canEdit}>
                  <option value="active">Active</option>
                  <option value="retired">Retired</option>
                  <option value="missing">Missing</option>
                  <option value="dead">Dead</option>
                </SelectField>
                <TextField id="hero-notes" label="Sheet notes" value={notes} onChange={setNotes} disabled={!bible.canEdit} />
              </div>
              {status === "dead" ? (
                <div className="mm-form-grid cols-3">
                  <SelectField id="died-era" label="Died — era" value={String(diedEra)} onChange={(v) => setDiedEra(Number(v))} disabled={!bible.canEdit}>
                    {(eras.length ? eras : [{ name: "Era 1", months: [] }]).map((er, i) => (
                      <option key={i} value={i}>{er.name}</option>
                    ))}
                  </SelectField>
                  <SelectField id="died-month" label="Died — month" value={String(diedMonth)} onChange={(v) => setDiedMonth(Number(v))} disabled={!bible.canEdit}>
                    {(eras[diedEra]?.months.length ? eras[diedEra].months : [{ name: "Month 1", days: 30 }]).map((m, i) => (
                      <option key={i} value={i}>{m.name}</option>
                    ))}
                  </SelectField>
                  <TextField id="died-day" label="Died — day" type="number" value={String(diedDay)} onChange={(v) => setDiedDay(Math.max(1, Number(v) || 1))} disabled={!bible.canEdit} />
                </div>
              ) : null}
              <AreaField id="hero-body" label="Bible notes" value={body} onChange={setBody} rows={4} disabled={!bible.canEdit} />
              <div className="mm-actions">
                <MeyButton type="submit" disabled={!bible.canEdit}>Save identity</MeyButton>
                <MeyButton
                  type="button"
                  variant="outline"
                  disabled={!bible.canEdit}
                  onClick={async () => {
                    await charactersStore.write({ ...character, finished: !character.finished, updated_at: nowIso() });
                    kickFlush();
                  }}
                >
                  {character.finished ? "Mark unfinished" : "Mark finished for a card"}
                </MeyButton>
                {!confirmDelete ? (
                  <MeyButton type="button" variant="ghost" disabled={!bible.canEdit} onClick={() => setConfirmDelete(true)}>Delete hero…</MeyButton>
                ) : (
                  <>
                    <span>Delete {entry.title} and their purchases?</span>
                    <MeyButton type="button" variant="outline" disabled={!bible.canEdit} onClick={() => void deleteHero()}>Yes, delete</MeyButton>
                    <MeyButton type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</MeyButton>
                  </>
                )}
              </div>
              {saved ? <p className="mm-muted" style={{ margin: 0 }}>{saved}</p> : null}
              {!bible.canEdit ? <p className="mm-muted" style={{ margin: 0 }}>Viewers read the roster; editors and owners make the changes.</p> : null}
            </form>
            <TotalsPlate bible={bible} characterId={character.id} />
          </>
        ) : null}

        {bible.canEdit ? (
          <form onSubmit={createHero} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
            <PlateLabel folio="Plate III">Plot a new hero</PlateLabel>
            <div className="mm-form-grid cols-3">
              <TextField id="new-hero-name" label="Name" value={newName} onChange={setNewName} placeholder="Your hero's name" />
              <TextField id="new-hero-alias" label="Alias / title" value={newAlias} onChange={setNewAlias} />
              <TextField id="new-hero-notes" label="First notes" value={newNotes} onChange={setNewNotes} />
            </div>
            <div className="mm-actions">
              <MeyButton type="submit" disabled={!newName.trim()}>Plot hero</MeyButton>
            </div>
          </form>
        ) : null}
      </Gate>
    </div>
  );
}

export function HeroPowersPage() {
  const bible = useBible();
  const { character } = useSelectedHero(bible);
  const [blocked, setBlocked] = useState<string | null>(null);
  const entry = character ? bible.entryById.get(character.entry_id) : undefined;
  const myGrants = character ? bible.grantsFor(character.id) : [];
  const grantByPower = new Map(myGrants.map((g) => [g.power_id, g]));
  const totals = character ? computeComposer(bible.pool, bible.powers, myGrants) : null;

  async function buy(powerId: string, tierIndex: number | null) {
    if (!character || !bible.workspaceId) return;
    setBlocked(null);
    if (tierIndex != null) {
      const candidate = overageIf(bible.pool, bible.powers, myGrants, { power_id: powerId, tier_index: tierIndex });
      if (candidate.overdrawn) {
        setBlocked(`Stopped: that puts ${entry?.title ?? "this hero"} ${candidate.overage} PTS over the ${candidate.pool} PTS pool (would spend ${candidate.spent} PTS). Nothing was bought.`);
        return;
      }
    }
    const existing = grantByPower.get(powerId);
    await setGrant(bible.workspaceId, character.id, powerId, tierIndex, existing?.id);
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Sun · Hero — Powers" title="Buy the ranks">
        The Academy menu is the only menu there is. Pick a tier and the pool spends itself — pick too much and the seat stops you, by exactly how many points over.
      </SeatHeader>
      <Gate bible={bible}>
        {!character ? (
          <EmptyPlate title="No hero to spend for">Plot a hero on the Sheet plate first.</EmptyPlate>
        ) : (
          <>
            <HeroPicker bible={bible} character={character.id} />
            {totals ? (
              <StatColumns stats={[
                ["Hero", entry?.title ?? ""],
                ["Pool", `${totals.pool} PTS`],
                ["Spent", `${totals.spent} PTS`],
                ["Remaining", `${totals.remaining} PTS`],
              ]} />
            ) : null}
            {blocked ? (
              <div className="mm-overage" role="alert"><strong>Not bought.</strong> {blocked}</div>
            ) : null}
            {bible.powers.length === 0 ? (
              <EmptyPlate title="The Academy menu is blank">
                Write your first power and its tiers in the <a className="mm-link" href="/academy/menu">Academy seat</a> — buying starts there.
              </EmptyPlate>
            ) : (
              bible.powers.map((power) => {
                const current = grantByPower.get(power.id);
                const tiers = Array.isArray(power.tiers) ? power.tiers : [];
                return (
                  <section key={power.id} className="mm-plate">
                    <PlateLabel folio="Power">{power.name}</PlateLabel>
                    {power.description ? <p className="mm-muted" style={{ marginTop: 0 }}>{power.description}</p> : null}
                    <div className="mm-actions" role="group" aria-label={`${power.name} tier`}>
                      <MeyButton type="button" size="sm" variant={current == null ? "default" : "outline"} disabled={!bible.canEdit} onClick={() => void buy(power.id, null)}>
                        None
                      </MeyButton>
                      {tiers.map((tier, i) => (
                        <MeyButton
                          key={i}
                          type="button"
                          size="sm"
                          variant={current?.tier_index === i ? "default" : "outline"}
                          disabled={!bible.canEdit}
                          onClick={() => void buy(power.id, i)}
                        >
                          {tier.label} · {tier.cost} PTS
                        </MeyButton>
                      ))}
                    </div>
                    {current ? (
                      <p className="mm-nums mm-muted" style={{ marginBottom: 0 }}>
                        Bought: {tiers[current.tier_index]?.label ?? `Tier ${current.tier_index + 1}`} (+{tiers[current.tier_index]?.cost ?? 0} PTS)
                      </p>
                    ) : null}
                  </section>
                );
              })
            )}
          </>
        )}
      </Gate>
    </div>
  );
}

export function HeroPeoplePage() {
  const bible = useBible();
  const { character } = useSelectedHero(bible);
  const [label, setLabel] = useState("");
  const [toId, setToId] = useState("");
  const entry = character ? bible.entryById.get(character.entry_id) : undefined;
  const mine = character
    ? bible.relationships.filter((r) => r.from_entry_id === character.entry_id || r.to_entry_id === character.entry_id)
    : [];

  async function createRel(e: React.FormEvent) {
    e.preventDefault();
    if (!character || !bible.workspaceId || !toId || !label.trim()) return;
    const now = nowIso();
    await relationshipsStore.write({
      id: newId(), workspace_id: bible.workspaceId,
      from_entry_id: character.entry_id, to_entry_id: toId, label: label.trim(),
      created_at: now, updated_at: now,
    });
    kickFlush();
    setLabel("");
  }

  return (
    <div className="mm-page">
      <SeatHeader eyebrow="Sun · Hero — People" title="People &amp; lines">
        Relationships the hero stands in — drawn here, filed in the bible, read by the graph.
      </SeatHeader>
      <Gate bible={bible}>
        {!character ? (
          <EmptyPlate title="No hero yet">Plot a hero on the Sheet plate first.</EmptyPlate>
        ) : (
          <>
            <HeroPicker bible={bible} character={character.id} />
            <div className="mm-plate">
              <PlateLabel folio="Lines">{entry?.title} stands in {mine.length} line{mine.length === 1 ? "" : "s"}</PlateLabel>
              {mine.length ? (
                <ul style={{ margin: 0, paddingLeft: "1.1rem", display: "grid", gap: ".4rem" }}>
                  {mine.map((r) => {
                    const outgoing = r.from_entry_id === character.entry_id;
                    const other = bible.entryById.get(outgoing ? (r.to_entry_id ?? "") : (r.from_entry_id ?? ""));
                    return (
                      <li key={r.id} className="mm-rowline">
                        <span>
                          {outgoing ? "→" : "←"} <em>{r.label}</em> — <span className="mm-name">{other?.title ?? "a deleted entry"}</span>
                        </span>
                        {bible.canEdit ? (
                          <MeyButton type="button" size="sm" variant="ghost" onClick={() => { void removeRow("relationships", r.id, bible.workspaceId ?? ""); }}>
                            Cut line
                          </MeyButton>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mm-muted" style={{ marginBottom: 0 }}>No lines drawn yet — the form below draws the first.</p>
              )}
            </div>
            {bible.canEdit ? (
              <form onSubmit={createRel} className="mm-plate" style={{ display: "grid", gap: "1rem" }}>
                <PlateLabel folio="Draw">Draw a line from {entry?.title}</PlateLabel>
                <div className="mm-form-grid cols-2">
                  <TextField id="rel-label" label="Relationship" value={label} onChange={setLabel} placeholder="leads the harbour watch of" />
                  <SelectField id="rel-to" label="To entry" value={toId} onChange={setToId}>
                    <option value="">Choose…</option>
                    {bible.entries.filter((e) => e.id !== character.entry_id).map((e) => (
                      <option key={e.id} value={e.id}>{e.title} ({e.kind})</option>
                    ))}
                  </SelectField>
                </div>
                <div className="mm-actions"><MeyButton type="submit" disabled={!label.trim() || !toId}>Draw line</MeyButton></div>
              </form>
            ) : null}
          </>
        )}
      </Gate>
    </div>
  );
}
