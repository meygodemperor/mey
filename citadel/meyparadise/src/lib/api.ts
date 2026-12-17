/**
 * Route-handler seat resolution for MeyParadise mutations. Every
 * mutation runs through a route handler with the service-role client
 * after identity is resolved from the session cookie — RLS has no
 * client write policies, so the handlers are the only write path and
 * they stamp the recording profile themselves.
 */
import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveSeat, type SeatContext } from "./server-data";
import { createServiceSupabaseClient } from "@meymatrix/supabase/server";

export interface SeatApi {
  svc: SupabaseClient;
  seat: SeatContext;
}

export async function requireSeatApi(): Promise<SeatApi | NextResponse> {
  const seat = await resolveSeat();
  if (!seat) {
    return NextResponse.json({ error: "Not signed in to a MeyParadise home." }, { status: 401 });
  }
  return { svc: createServiceSupabaseClient(), seat };
}

export function strField(body: Record<string, unknown>, key: string, max = 1000): string {
  const v = body[key];
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function numField(body: Record<string, unknown>, key: string): number | null {
  const v = body[key];
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

export function ok(data: Record<string, unknown>, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}
