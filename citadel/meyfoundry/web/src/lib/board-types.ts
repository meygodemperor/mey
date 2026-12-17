/**
 * Board view types — client-safe shapes shared by the server data
 * fetchers and client components. No server imports live here:
 * importing a server-data module from a client component drags
 * next/headers into the browser bundle.
 */

export type ProfileRole = "forgemaster" | "hero";

export interface ProfileRow {
  id: string;
  user_id: string | null;
  slug: string;
  display_name: string;
  role: ProfileRole;
  bio: string;
  avatar_path: string | null;
  created_at: string;
}

export type ItemKind = "suit" | "gadget" | "armor" | "tool" | "prop";
export type PhotoSource = "upload" | "commons" | "none";

export interface ItemRow {
  id: string;
  slug: string;
  name: string;
  kind: ItemKind;
  description: string;
  specs: Record<string, string>;
  price_cents: number;
  photo_url: string | null;
  photo_source: PhotoSource;
  photo_credit: string;
  commons_query: string;
  active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface MaterialRow {
  id: string;
  sku: string;
  name: string;
  unit: string;
  unit_cost_cents: number;
  reorder_threshold: number;
  active: boolean;
  created_at: string;
}

export interface LotRow {
  id: string;
  material_id: string;
  lot_code: string;
  supplier: string;
  qty_received: number;
  unit_cost_cents: number;
  note: string;
  received_by: string | null;
  received_at: string;
}

export type LedgerKind = "in" | "reserve" | "consume" | "release" | "return";

export interface LedgerRow {
  id: string;
  material_id: string;
  lot_id: string | null;
  order_id: string | null;
  kind: LedgerKind;
  qty: number;
  unit_cost_cents: number;
  note: string;
  actor_id: string | null;
  client_op_id: string | null;
  created_at: string;
}

export interface StockRow {
  material_id: string;
  sku: string;
  name: string;
  unit: string;
  reorder_threshold: number;
  on_hand: number;
  reserved: number;
  available: number;
  stock_value_cents: number;
}

export type OrderStatus =
  | "design"
  | "reserved"
  | "in_forge"
  | "quality_check"
  | "delivered_pending_hero"
  | "delivered"
  | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "design",
  "reserved",
  "in_forge",
  "quality_check",
  "delivered_pending_hero",
  "delivered",
  "cancelled",
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  design: "Design",
  reserved: "Materials reserved",
  in_forge: "In the forge",
  quality_check: "Quality check",
  delivered_pending_hero: "Awaiting hero",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Foregemaster edges of the status machine (the RPC enforces the same map). */
export const MASTER_NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  design: ["reserved", "cancelled"],
  reserved: ["in_forge", "cancelled"],
  in_forge: ["quality_check", "cancelled"],
  quality_check: ["delivered_pending_hero", "in_forge", "cancelled"],
  delivered_pending_hero: ["in_forge", "cancelled"],
};

/** Hero edges: only on your own build, only at the acceptance step. */
export const HERO_NEXT_STATUSES: Partial<Record<OrderStatus, OrderStatus[]>> = {
  delivered_pending_hero: ["delivered", "in_forge"],
};

export interface StatusHistoryEntry {
  to: OrderStatus;
  by: string | null;
  at: string;
  note: string;
}

export interface OrderRow {
  id: string;
  code: string;
  item_id: string | null;
  hero_profile_id: string | null;
  created_by: string | null;
  title: string;
  status: OrderStatus;
  status_by: string | null;
  status_at: string | null;
  status_history: StatusHistoryEntry[];
  note: string;
  client_op_id: string | null;
  last_client_op_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderLineView {
  id: string;
  material_id: string;
  lot_id: string | null;
  qty: number;
  unit_cost_cents: number;
  material_name: string;
  sku: string;
  unit: string;
}

export interface OrderView extends OrderRow {
  item_name: string | null;
  hero_name: string | null;
  creator_name: string | null;
  status_by_name: string | null;
  lines: OrderLineView[];
  material_cost_cents: number;
  reserved_cents: number;
}

export type LoadoutSlot = "worn" | "carried" | "stowed";

export interface LoadoutItemView {
  id: string;
  loadout_id: string;
  item_id: string;
  slot: LoadoutSlot;
  qty: number;
  assigned_by: string | null;
  created_at: string;
  item_name: string;
  item_slug: string;
  item_kind: ItemKind;
}

export interface LoadoutView {
  id: string;
  hero_profile_id: string;
  hero_name: string;
  created_by: string | null;
  name: string;
  note: string;
  created_at: string;
  items: LoadoutItemView[];
}

export interface LedgerView extends LedgerRow {
  material_name: string;
  sku: string;
  unit: string;
  order_code: string | null;
  actor_name: string | null;
}

export interface HomeStats {
  items: number;
  materials: number;
  heroes: number;
  orders_open: number;
  orders_delivered: number;
  stock_value_cents: number;
  low_stock_count: number;
}

export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  const grouped = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}$${grouped}.${String(rem).padStart(2, "0")}`;
}

export function formatQty(qty: number): string {
  return Number.isInteger(qty) ? String(qty) : qty.toFixed(2).replace(/0+$/, "").replace(/\.$/, ".0");
}
