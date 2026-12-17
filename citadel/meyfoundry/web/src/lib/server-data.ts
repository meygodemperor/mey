import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import type {
  HomeStats,
  ItemRow,
  LedgerView,
  LoadoutItemView,
  LoadoutView,
  LotRow,
  MaterialRow,
  OrderLineView,
  OrderView,
  ProfileRow,
  StockRow,
} from "./board-types";

/**
 * Server data layer — every read behind the pages. Stock, costs and
 * counts derive from the ledger views (meyfoundry_stock,
 * meyfoundry_order_costs), never from stored counters.
 */

type Client = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function client(): Promise<Client> {
  return createServerSupabaseClient();
}

async function getProfiles(): Promise<Map<string, ProfileRow>> {
  const sb = await client();
  const { data } = await sb.from("meyfoundry_profiles").select("*");
  return new Map(((data ?? []) as ProfileRow[]).map((p) => [p.id, p]));
}

export async function getAllProfiles(): Promise<ProfileRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyfoundry_profiles")
    .select("*")
    .order("display_name");
  return (data ?? []) as ProfileRow[];
}

/** Front-door numbers, all derived: catalogue/stock/orders/profiles. */
export async function getHomeStats(): Promise<HomeStats | null> {
  try {
    const sb = await client();
    const [items, materials, profiles, floor, stock] = await Promise.all([
      sb.from("meyfoundry_items").select("id", { count: "exact", head: true }).eq("active", true),
      sb.from("meyfoundry_materials").select("id", { count: "exact", head: true }).eq("active", true),
      sb.from("meyfoundry_profiles").select("id, role"),
      // Orders are seat data; the counts view exposes only tallies so
      // the signed-out front door never shows a false zero.
      sb.from("meyfoundry_floor_counts").select("*").maybeSingle(),
      sb.from("meyfoundry_stock").select("*"),
    ]);
    if (items.error || materials.error) return null;
    const floorRow = (floor.data ?? {}) as { orders_open?: number; orders_delivered?: number };
    const stockRows = (stock.data ?? []) as StockRow[];
    return {
      items: items.count ?? 0,
      materials: materials.count ?? 0,
      heroes: ((profiles.data ?? []) as { role: string }[]).filter((p) => p.role === "hero").length,
      orders_open: floorRow.orders_open ?? 0,
      orders_delivered: floorRow.orders_delivered ?? 0,
      stock_value_cents: stockRows.reduce((n, s) => n + (s.stock_value_cents ?? 0), 0),
      low_stock_count: stockRows.filter((s) => Number(s.available) <= Number(s.reorder_threshold)).length,
    };
  } catch {
    return null;
  }
}

export async function getCatalogue(): Promise<ItemRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyfoundry_items")
    .select("*")
    .eq("active", true)
    .order("kind")
    .order("name");
  return (data ?? []) as ItemRow[];
}

export async function getMaterials(): Promise<MaterialRow[]> {
  const sb = await client();
  const { data } = await sb
    .from("meyfoundry_materials")
    .select("*")
    .eq("active", true)
    .order("sku");
  return (data ?? []) as MaterialRow[];
}

export interface StockBoard {
  stock: StockRow[];
  lots: (LotRow & { material_name: string; sku: string })[];
  ledger: LedgerView[];
}

export async function getStockBoard(): Promise<StockBoard> {
  const sb = await client();
  const profiles = await getProfiles();
  const [{ data: stock }, { data: lots }, { data: ledger }, { data: orders }] = await Promise.all([
    sb.from("meyfoundry_stock").select("*").order("sku"),
    sb.from("meyfoundry_lots").select("*").order("received_at", { ascending: false }),
    sb.from("meyfoundry_ledger").select("*").order("created_at", { ascending: false }).limit(40),
    sb.from("meyfoundry_orders").select("id, code"),
  ]);
  const materials = await getMaterials();
  const matById = new Map(materials.map((m) => [m.id, m]));
  const codeById = new Map(((orders ?? []) as { id: string; code: string }[]).map((o) => [o.id, o.code]));
  return {
    stock: (stock ?? []) as StockRow[],
    lots: (((lots ?? []) as LotRow[]).map((l) => ({
      ...l,
      material_name: matById.get(l.material_id)?.name ?? "Material",
      sku: matById.get(l.material_id)?.sku ?? "",
    }))),
    ledger: (((ledger ?? []) as LedgerView[]).map((row) => {
      const base = row as unknown as LedgerView;
      return {
        ...base,
        material_name: matById.get(base.material_id)?.name ?? "Material",
        sku: matById.get(base.material_id)?.sku ?? "",
        unit: matById.get(base.material_id)?.unit ?? "",
        order_code: base.order_id ? (codeById.get(base.order_id) ?? null) : null,
        actor_name: base.actor_id ? (profiles.get(base.actor_id)?.display_name ?? null) : null,
      };
    })),
  };
}

const STATUS_ORDER: Record<string, number> = {
  design: 0,
  reserved: 1,
  in_forge: 2,
  quality_check: 3,
  delivered_pending_hero: 4,
  delivered: 5,
  cancelled: 6,
};

export async function getOrdersBoard(): Promise<OrderView[]> {
  const sb = await client();
  const profiles = await getProfiles();
  const [{ data: orders }, { data: lines }, { data: costs }, { data: items }] = await Promise.all([
    sb.from("meyfoundry_orders").select("*").order("created_at", { ascending: false }),
    sb.from("meyfoundry_order_lines").select("*"),
    sb.from("meyfoundry_order_costs").select("*"),
    sb.from("meyfoundry_items").select("id, name"),
  ]);
  const materials = await getMaterials();
  const matById = new Map(materials.map((m) => [m.id, m]));
  const itemName = new Map(((items ?? []) as { id: string; name: string }[]).map((i) => [i.id, i.name]));
  const costById = new Map(
    ((costs ?? []) as { order_id: string; material_cost_cents: number; reserved_cents: number }[]).map(
      (c) => [c.order_id, c],
    ),
  );
  const linesByOrder = new Map<string, OrderLineView[]>();
  for (const line of (lines ?? []) as OrderLineView[]) {
    const m = matById.get(line.material_id);
    const view: OrderLineView = {
      ...line,
      material_name: m?.name ?? "Material",
      sku: m?.sku ?? "",
      unit: m?.unit ?? "",
    };
    const arr = linesByOrder.get((line as unknown as { order_id: string }).order_id) ?? [];
    arr.push(view);
    linesByOrder.set((line as unknown as { order_id: string }).order_id, arr);
  }
  const rows = ((orders ?? []) as OrderView[]).map((o) => ({
    ...o,
    item_name: o.item_id ? (itemName.get(o.item_id) ?? null) : null,
    hero_name: o.hero_profile_id ? (profiles.get(o.hero_profile_id)?.display_name ?? null) : null,
    creator_name: o.created_by ? (profiles.get(o.created_by)?.display_name ?? null) : null,
    status_by_name: o.status_by ? (profiles.get(o.status_by)?.display_name ?? null) : null,
    lines: linesByOrder.get(o.id) ?? [],
    material_cost_cents: costById.get(o.id)?.material_cost_cents ?? 0,
    reserved_cents: costById.get(o.id)?.reserved_cents ?? 0,
  }));
  rows.sort((a, b) => {
    const d = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
    return d !== 0 ? d : b.created_at.localeCompare(a.created_at);
  });
  return rows;
}

export async function getLoadoutBoard(): Promise<{ loadouts: LoadoutView[]; items: ItemRow[] }> {
  const sb = await client();
  const profiles = await getProfiles();
  const [{ data: loadouts }, { data: linkRows }, items] = await Promise.all([
    sb.from("meyfoundry_loadouts").select("*").order("created_at"),
    sb.from("meyfoundry_loadout_items").select("*").order("created_at"),
    getCatalogue(),
  ]);
  const itemById = new Map(items.map((i) => [i.id, i]));
  const views: LoadoutView[] = ((loadouts ?? []) as LoadoutView[]).map((l) => {
    const mine = (((linkRows ?? []) as LoadoutItemView[]).filter((r) => r.loadout_id === l.id).map((r) => {
      const item = itemById.get(r.item_id);
      return {
        ...r,
        item_name: item?.name ?? "Catalogue item",
        item_slug: item?.slug ?? "",
        item_kind: item?.kind ?? "gadget",
      } as LoadoutItemView;
    }));
    const slotRank = { worn: 0, carried: 1, stowed: 2 } as const;
    mine.sort((a, b) => slotRank[a.slot] - slotRank[b.slot] || a.item_name.localeCompare(b.item_name));
    return {
      ...l,
      hero_name: profiles.get(l.hero_profile_id)?.display_name ?? "Hero",
      items: mine,
    };
  });
  views.sort((a, b) => a.hero_name.localeCompare(b.hero_name) || a.name.localeCompare(b.name));
  return { loadouts: views, items };
}
