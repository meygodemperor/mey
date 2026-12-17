"use client";

/**
 * LoadoutPlanner — assign catalogue gear to a hero profile. The chain
 * surface (MeyMandalaTabChain) reads hero → loadout → slot at a
 * glance; slot groups list the equipped items with remove controls.
 * Creates and assigns POST to /api/loadouts.
 */
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyMandalaTabChain, MeySelect } from "@meymatrix/ui";
import type { ItemRow, LoadoutSlot, LoadoutView, ProfileRow } from "@/lib/board-types";

const SLOT_ELEMENT = { worn: "earth", carried: "air", stowed: "water" } as const;
const SLOT_LABEL: Record<LoadoutSlot, string> = { worn: "Worn", carried: "Carried", stowed: "Stowed" };
const SLOTS: LoadoutSlot[] = ["worn", "carried", "stowed"];

export default function LoadoutPlanner({
  loadouts,
  items,
  profiles,
  myProfileId,
  myRole,
}: {
  loadouts: LoadoutView[];
  items: ItemRow[];
  profiles: ProfileRow[];
  myProfileId: string;
  myRole: string;
}) {
  const router = useRouter();
  const isMaster = myRole === "forgemaster";
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [newName, setNewName] = useState("");
  const [newHero, setNewHero] = useState(myProfileId);
  const [assignLoadout, setAssignLoadout] = useState(loadouts[0]?.id ?? "");
  const [assignItem, setAssignItem] = useState(items[0]?.id ?? "");
  const [assignSlot, setAssignSlot] = useState<LoadoutSlot>("carried");
  const [assignQty, setAssignQty] = useState("1");

  async function post(body: Record<string, unknown>): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/loadouts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "The planner refused that move.");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "The planner refused that move.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (await post({ action: "create", name: newName.trim(), hero_profile_id: newHero })) {
      setNewName("");
      router.refresh();
    }
  }

  async function onAssign(e: FormEvent) {
    e.preventDefault();
    if (
      await post({
        action: "assign",
        loadout_id: assignLoadout,
        item_id: assignItem,
        slot: assignSlot,
        qty: Number(assignQty) || 1,
      })
    ) {
      router.refresh();
    }
  }

  async function onUnassign(loadout: LoadoutView, loadoutItemId: string) {
    if (await post({ action: "unassign", loadout_id: loadout.id, loadout_item_id: loadoutItemId })) {
      router.refresh();
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-4 lg:grid-cols-2">
        <MeyCard className="p-5">
          <h2 className="font-heading text-xl font-semibold">New loadout</h2>
          <form className="mt-4 flex flex-col gap-3" onSubmit={onCreate}>
            <div>
              <MeyLabel htmlFor="lo-hero">Hero</MeyLabel>
              <MeySelect id="lo-hero" value={newHero} onChange={(e) => setNewHero(e.target.value)} disabled={!isMaster}>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.display_name}{p.role === "forgemaster" ? " · forgemaster" : ""}</option>
                ))}
              </MeySelect>
              {!isMaster ? (
                <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>Heroes build their own loadouts; the forgemaster can build for anyone.</p>
              ) : null}
            </div>
            <div>
              <MeyLabel htmlFor="lo-name">Loadout name</MeyLabel>
              <MeyInput id="lo-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Night patrol" required />
            </div>
            <MeyButton type="submit" disabled={busy || !newName.trim()}>Create loadout</MeyButton>
          </form>
        </MeyCard>

        <MeyCard className="p-5">
          <h2 className="font-heading text-xl font-semibold">Assign gear</h2>
          <form className="mt-4 flex flex-col gap-3" onSubmit={onAssign}>
            <div>
              <MeyLabel htmlFor="as-loadout">Loadout</MeyLabel>
              <MeySelect id="as-loadout" value={assignLoadout} onChange={(e) => setAssignLoadout(e.target.value)}>
                {loadouts.map((l) => (
                  <option key={l.id} value={l.id}>{l.hero_name} — {l.name}</option>
                ))}
              </MeySelect>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <MeyLabel htmlFor="as-item">Catalogue item</MeyLabel>
                <MeySelect id="as-item" value={assignItem} onChange={(e) => setAssignItem(e.target.value)}>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </MeySelect>
              </div>
              <div>
                <MeyLabel htmlFor="as-slot">Slot</MeyLabel>
                <MeySelect id="as-slot" value={assignSlot} onChange={(e) => setAssignSlot(e.target.value as LoadoutSlot)}>
                  {SLOTS.map((s) => (
                    <option key={s} value={s}>{SLOT_LABEL[s]}</option>
                  ))}
                </MeySelect>
              </div>
              <div>
                <MeyLabel htmlFor="as-qty">Qty</MeyLabel>
                <MeyInput id="as-qty" inputMode="numeric" value={assignQty} onChange={(e) => setAssignQty(e.target.value)} />
              </div>
            </div>
            <MeyButton type="submit" variant="outline" disabled={busy || !assignLoadout || !assignItem}>
              Assign to loadout
            </MeyButton>
          </form>
        </MeyCard>
      </div>

      {error ? <p className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}

      <div className="flex flex-col gap-6">
        {loadouts.map((loadout) => (
          <MeyCard key={loadout.id} className="p-5">
            <div className="flex flex-wrap items-center gap-4">
              <h3 className="font-heading text-xl font-semibold">
                {loadout.hero_name} <span style={{ color: "var(--mey-text-muted)" }}>· {loadout.name}</span>
              </h3>
              <MeyMandalaTabChain
                eyes={[
                  { element: "sun", label: loadout.hero_name },
                  { element: "earth", label: loadout.name },
                  ...SLOTS.filter((s) => loadout.items.some((i) => i.slot === s)).map((s) => ({
                    element: SLOT_ELEMENT[s],
                    label: SLOT_LABEL[s],
                  })),
                ]}
              />
            </div>
            {loadout.note ? (
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>{loadout.note}</p>
            ) : null}
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {SLOTS.map((slot) => {
                const mine = loadout.items.filter((i) => i.slot === slot);
                return (
                  <div key={slot}>
                    <h4 className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.14em]" style={{ color: "var(--mey-accent)" }}>
                      {SLOT_LABEL[slot]} ({mine.length})
                    </h4>
                    {mine.length === 0 ? (
                      <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>Nothing {slot === "worn" ? "worn" : slot}.</p>
                    ) : (
                      <ul className="mt-2 flex flex-col gap-2">
                        {mine.map((i) => (
                          <li key={i.id} className="flex items-center justify-between gap-2 text-sm">
                            <span>
                              {i.item_name}
                              {i.qty > 1 ? <span style={{ color: "var(--mey-text-muted)" }}> × {i.qty}</span> : null}
                            </span>
                            <MeyButton type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void onUnassign(loadout, i.id)}>
                              Remove
                            </MeyButton>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </MeyCard>
        ))}
        {loadouts.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No loadouts yet — create the first one above.</p>
        ) : null}
      </div>
    </div>
  );
}
