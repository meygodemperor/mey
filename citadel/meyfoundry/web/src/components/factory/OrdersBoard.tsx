"use client";

/**
 * OrdersBoard — the workshop queue. The forgemaster advances orders
 * through the status machine; advances POST to /api/orders and, when
 * the network fails, queue in IndexedDB (offline mirror badges on the
 * card) and flush on reconnect via the PWA mount. Heroes (and the
 * forgemaster) commission new builds with a material bill.
 */
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeySelect } from "@meymatrix/ui";
import {
  NEXT_STATUSES,
  STATUS_LABELS,
  formatCents,
  formatQty,
  type ItemRow,
  type MaterialRow,
  type OrderStatus,
  type OrderView,
  type ProfileRow,
} from "@/lib/board-types";
import { enqueueAdvance, listPendingAdvances, newOpId } from "@/lib/offline";
import { formatDateShort } from "@/lib/format";

interface LineDraft {
  material_id: string;
  qty: string;
}

export default function OrdersBoard({
  orders,
  materials,
  profiles,
  items,
  myProfileId,
  myRole,
}: {
  orders: OrderView[];
  materials: MaterialRow[];
  profiles: ProfileRow[];
  items: ItemRow[];
  myProfileId: string;
  myRole: string;
}) {
  const router = useRouter();
  const isMaster = myRole === "forgemaster";
  const [pending, setPending] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [heroId, setHeroId] = useState(myProfileId);
  const [itemId, setItemId] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([{ material_id: materials[0]?.id ?? "", qty: "1" }]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void listPendingAdvances().then((ops) => {
      const map: Record<string, string> = {};
      for (const op of ops) map[op.order_id] = STATUS_LABELS[op.to];
      setPending(map);
    });
  }, []);

  async function advance(order: OrderView, to: OrderStatus) {
    setBusyId(order.id);
    setError(null);
    const op = {
      id: newOpId(),
      updated_at: new Date().toISOString(),
      order_id: order.id,
      to,
      note: "",
    };
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "advance", order_id: op.order_id, to, client_op_id: op.id, note: "" }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "The forge refused that move.");
      }
      router.refresh();
    } catch (err) {
      // Offline or unreachable: queue the op locally; the board badges
      // it and the flush replays it with the same client_op_id.
      await enqueueAdvance(op).catch(() => undefined);
      setPending((p) => ({ ...p, [order.id]: STATUS_LABELS[to] }));
      setError(
        err instanceof Error && err.message !== "Failed to fetch"
          ? `${err.message} Queued offline instead.`
          : "Offline — the move is queued on this device and will flush on reconnect.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create",
          client_op_id: newOpId(),
          title: title.trim(),
          item_id: itemId || null,
          hero_profile_id: heroId || myProfileId,
          lines: lines
            .filter((l) => l.material_id && Number(l.qty) > 0)
            .map((l) => ({ material_id: l.material_id, qty: Number(l.qty) })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Could not commission the build.");
      setTitle("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not commission the build.");
    } finally {
      setCreating(false);
    }
  }

  const open = orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled");
  const delivered = orders.filter((o) => o.status === "delivered");
  const cancelled = orders.filter((o) => o.status === "cancelled");

  return (
    <div className="flex flex-col gap-8">
      <MeyCard className="p-5">
        <h2 className="font-heading text-xl font-semibold">Commission a build</h2>
        <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          A design-stage order with its bill of materials. The forgemaster reserves stock to start it.
        </p>
        <form className="mt-4 flex flex-col gap-3" onSubmit={onCreate}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <MeyLabel htmlFor="ord-title">Title</MeyLabel>
              <MeyInput id="ord-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Spare cape — Juno" required />
            </div>
            <div>
              <MeyLabel htmlFor="ord-hero">For hero</MeyLabel>
              <MeySelect id="ord-hero" value={heroId} onChange={(e) => setHeroId(e.target.value)}>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>{p.display_name}</option>
                ))}
              </MeySelect>
            </div>
            <div>
              <MeyLabel htmlFor="ord-item">Catalogue item (optional)</MeyLabel>
              <MeySelect id="ord-item" value={itemId} onChange={(e) => setItemId(e.target.value)}>
                <option value="">Custom build</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </MeySelect>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <MeyLabel>Bill of materials</MeyLabel>
            {lines.map((line, idx) => (
              <div key={idx} className="flex flex-wrap items-end gap-2">
                <div className="min-w-52 flex-1">
                  <MeySelect
                    aria-label="Material"
                    value={line.material_id}
                    onChange={(e) => setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, material_id: e.target.value } : l)))}
                  >
                    {materials.map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.sku})</option>
                    ))}
                  </MeySelect>
                </div>
                <div className="w-28">
                  <MeyInput
                    aria-label="Quantity"
                    inputMode="decimal"
                    value={line.qty}
                    onChange={(e) => setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, qty: e.target.value } : l)))}
                  />
                </div>
                <MeyButton
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={lines.length <= 1}
                  onClick={() => setLines((ls) => ls.filter((_, i) => i !== idx))}
                >
                  Remove
                </MeyButton>
              </div>
            ))}
            <div>
              <MeyButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLines((ls) => [...ls, { material_id: materials[0]?.id ?? "", qty: "1" }])}
              >
                Add material line
              </MeyButton>
            </div>
          </div>
          <div>
            <MeyButton type="submit" disabled={creating || !title.trim()}>
              {creating ? "Commissioning…" : "Commission build"}
            </MeyButton>
          </div>
        </form>
      </MeyCard>

      {error ? <p className="text-sm" style={{ color: "var(--mey-danger)" }}>{error}</p> : null}

      <section>
        <h2 className="font-heading text-2xl font-semibold">On the floor ({open.length} open)</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {open.map((order) => (
            <MeyCard key={order.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[0.7rem] font-bold tracking-[0.12em]" style={{ color: "var(--mey-accent)" }}>
                    {order.code}
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-semibold leading-snug">{order.title}</h3>
                </div>
                <span
                  className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[0.65rem] font-bold uppercase tracking-wider"
                  style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
                >
                  {STATUS_LABELS[order.status]}
                </span>
              </div>
              <p className="mt-2 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {order.item_name ? `${order.item_name} · ` : ""}
                for {order.hero_name ?? "a hero"} · commissioned {formatDateShort(order.created_at)}
              </p>
              <ul className="mt-3 flex flex-col gap-1 text-sm">
                {order.lines.map((l) => (
                  <li key={l.id} className="flex justify-between gap-2">
                    <span>{l.material_name}</span>
                    <span className="font-mono" style={{ color: "var(--mey-text-muted)" }}>
                      {formatQty(l.qty)} {l.unit}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                Spent {formatCents(order.material_cost_cents)}
                {order.reserved_cents > 0 ? ` · reserved ${formatCents(order.reserved_cents)}` : ""}
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                Last move: {STATUS_LABELS[order.status]}
                {order.status_by_name ? ` by ${order.status_by_name}` : ""}
                {order.status_at ? ` · ${formatDateShort(order.status_at)}` : ""}
              </p>
              {pending[order.id] ? (
                <p className="mt-2 text-xs font-bold" style={{ color: "var(--mey-warning)" }}>
                  Queued offline → {pending[order.id]} (flushes on reconnect)
                </p>
              ) : null}
              {isMaster ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {(NEXT_STATUSES[order.status] ?? []).map((to) => (
                    <MeyButton
                      key={to}
                      size="sm"
                      variant={to === "cancelled" ? "ghost" : "default"}
                      disabled={busyId === order.id}
                      onClick={() => void advance(order, to)}
                    >
                      {busyId === order.id ? "Moving…" : `→ ${STATUS_LABELS[to]}`}
                    </MeyButton>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs" style={{ color: "var(--mey-text-muted)" }}>
                  Only the forgemaster advances orders.
                </p>
              )}
            </MeyCard>
          ))}
          {open.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>No open orders. Commission the first build above.</p>
          ) : null}
        </div>
      </section>

      {delivered.length > 0 ? (
        <section>
          <h2 className="font-heading text-2xl font-semibold">Delivered ({delivered.length})</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {delivered.map((o) => (
              <li key={o.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
                <span className="font-mono font-bold" style={{ color: "var(--mey-accent)" }}>{o.code}</span>
                <span>{o.title}</span>
                <span style={{ color: "var(--mey-text-muted)" }}>
                  for {o.hero_name ?? "a hero"} · materials {formatCents(o.material_cost_cents)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {cancelled.length > 0 ? (
        <section>
          <h2 className="font-heading text-2xl font-semibold">Cancelled ({cancelled.length})</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {cancelled.map((o) => (
              <li key={o.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
                <span className="font-mono font-bold" style={{ color: "var(--mey-text-muted)" }}>{o.code}</span>
                <span>{o.title}</span>
                <span style={{ color: "var(--mey-text-muted)" }}>reservations released</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
