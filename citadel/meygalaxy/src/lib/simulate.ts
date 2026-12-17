/**
 * MeyGalaxy simulation engine — pure and deterministic.
 *
 * A tick is a closed-form function of its inputs (design budgets derived
 * from the parts list, world dossier params, phase plan, tick number).
 * Same inputs → same outputs, always: re-running a tick replays the
 * identical row (the API upserts on run_key). There is no randomness, no
 * clock, no I/O here — that is what makes the proof script meaningful.
 *
 * Everything this module emits is SIMULATION. The resource model below is
 * a documented set of modelling assumptions (constants at the top), never
 * measurements: no flight hardware exists.
 */
import type {
  Budgets,
  DesignPart,
  MissionPhase,
  Part,
  PhaseKind,
  ReadinessCheck,
  SimulationInputs,
  SimulationOutputs,
  World,
} from "./board-types";

/** Model constants (simulation assumptions, surfaced in the UI). */
export const SIM_MODEL = {
  /** Fraction of a daughter probe's mass that must be fabricated on-world. */
  replication_fraction: 0.55,
  /** Refinery yield: refined metal per kg mined at metal_fraction = 1. */
  refinery_yield: 0.8,
  /** Regolith moved per refinery per tick (kg), scaled by richness. */
  mining_kg_per_refinery_tick: 1200,
  /** Fabricated kg per fabricator bay per tick at full throttle. */
  fabrication_kg_per_bay_tick: 850,
  /** Below this compute, autonomy throttles all rates (model rule). */
  min_autonomy_gflops: 100,
  autonomy_throttle: 0.25,
  /** Density assumed when a dossier has none (flagged in outputs). */
  default_density_g_cm3: 2.7,
} as const;

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Derive a design's budgets from its parts composition. Never typed by hand. */
export function deriveBudgets(parts: Part[], composition: Pick<DesignPart, "part_id" | "qty">[]): Budgets {
  const byId = new Map(parts.map((p) => [p.id, p]));
  const counts: Budgets["counts"] = {
    structure: 0, propulsion: 0, power: 0, compute: 0, refinery: 0, fabricator: 0, sensor: 0, comms: 0,
  };
  let mass = 0, generated = 0, draw = 0, compute = 0, cost = 0, partCount = 0;
  for (const line of composition) {
    const part = byId.get(line.part_id);
    if (!part || line.qty < 1) continue;
    counts[part.kind] += line.qty;
    partCount += line.qty;
    mass += part.mass_kg * line.qty;
    if (part.kind === "power") generated += part.power_w * line.qty;
    else draw += part.power_w * line.qty;
    compute += part.compute_gflops * line.qty;
    cost += part.cost_units * line.qty;
  }
  return {
    mass_kg: round6(mass),
    power_generated_w: round6(generated),
    power_draw_w: round6(draw),
    power_margin_w: round6(generated - draw),
    compute_gflops: round6(compute),
    cost_units: round6(cost),
    counts,
    part_count: partCount,
  };
}

/** Metal fraction model: dossiers denser than ~1 g/cm3 carry more metal. */
export function metalFraction(density_g_cm3: number): number {
  return clamp01((density_g_cm3 - 1.0) / 4.5) * 0.8 + 0.05;
}

function phaseAtTick(plan: SimulationInputs["phase_plan"], tick: number): {
  phase: PhaseKind | "complete";
  progress: number;
} {
  if (!plan.length) return { phase: "mine", progress: 0 };
  let elapsed = 0;
  const total = plan.reduce((s, p) => s + p.duration_ticks, 0);
  for (const step of plan) {
    if (tick <= elapsed + step.duration_ticks) {
      return { phase: step.phase, progress: clamp01(tick / total) };
    }
    elapsed += step.duration_ticks;
  }
  return { phase: "complete", progress: 1 };
}

/** Canonical stringify (sorted keys) for the inputs hash. */
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(",")}}`;
}

export function hashInputs(inputs: SimulationInputs): string {
  const s = canonical(inputs);
  let h1 = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h1 ^= s.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
  }
  return `fnv1a:${h1.toString(16).padStart(8, "0")}`;
}

/** Run one deterministic simulation tick. Pure: same inputs, same outputs. */
export function runTick(inputs: SimulationInputs): SimulationOutputs {
  const tick = Math.max(1, Math.trunc(inputs.tick_no));
  const b = inputs.budgets;
  const densityAssumed = inputs.world_density_g_cm3 === null;
  const density = inputs.world_density_g_cm3 ?? SIM_MODEL.default_density_g_cm3;
  const metal = metalFraction(density);

  const warnings: string[] = [];
  if (densityAssumed) warnings.push(`World density unknown in dossier — model assumed ${SIM_MODEL.default_density_g_cm3} g/cm3.`);
  if (b.counts.refinery === 0) warnings.push("No refinery in design — nothing can be refined.");
  if (b.counts.fabricator === 0) warnings.push("No fabricator bay in design — build progress stays at zero.");
  if (b.power_margin_w < 0) warnings.push("Power draw exceeds generation — all rates throttled by the power margin.");

  const powerThrottle = b.power_draw_w > 0 ? clamp01(b.power_generated_w / b.power_draw_w) : 0;
  const autonomyThrottle = b.compute_gflops >= SIM_MODEL.min_autonomy_gflops ? 1 : SIM_MODEL.autonomy_throttle;
  if (autonomyThrottle < 1) warnings.push(`Compute ${b.compute_gflops} GFLOPS is below the ${SIM_MODEL.min_autonomy_gflops} GFLOPS autonomy floor — rates throttled to ${SIM_MODEL.autonomy_throttle}x.`);
  const throttle = powerThrottle * autonomyThrottle;

  const mined = SIM_MODEL.mining_kg_per_refinery_tick * b.counts.refinery * (0.5 + metal) * throttle * tick;
  const refined = b.counts.refinery > 0 ? mined * metal * SIM_MODEL.refinery_yield : 0;
  const fabricatedCap = SIM_MODEL.fabrication_kg_per_bay_tick * b.counts.fabricator * throttle * tick;
  const fabricated = Math.min(refined, fabricatedCap);
  const daughterMass = b.mass_kg * SIM_MODEL.replication_fraction;
  const buildFraction = daughterMass > 0 ? clamp01(fabricated / daughterMass) : 0;

  const { phase, progress } = phaseAtTick(inputs.phase_plan, tick);

  return {
    tick_no: tick,
    phase,
    mined_kg: round6(mined),
    refined_metal_kg: round6(refined),
    fabricated_kg: round6(fabricated),
    build_fraction: round6(buildFraction),
    mission_progress: round6(progress),
    power_margin_w: b.power_margin_w,
    throttle: round6(throttle),
    metal_fraction: round6(metal),
    density_assumed: densityAssumed,
    warnings,
    inputs_hash: hashInputs({ ...inputs, tick_no: tick }),
  };
}

/** Replay-safe run key: one row per owner per mission/design per tick. */
export function simRunKey(missionId: string | null, designId: string, tick: number): string {
  return `${missionId ?? designId}:${Math.max(1, Math.trunc(tick))}`;
}

/** Build tick inputs from a design composition + world + optional phase plan. */
export function tickInputsFor(args: {
  tick: number;
  parts: Part[];
  composition: Pick<DesignPart, "part_id" | "qty">[];
  world: World;
  phases: MissionPhase[];
}): SimulationInputs {
  const budgets = deriveBudgets(args.parts, args.composition);
  return {
    tick_no: args.tick,
    budgets,
    world_name: args.world.name,
    world_diameter_km: args.world.diameter_km,
    world_density_g_cm3: args.world.density_g_cm3,
    world_semimajor_au: args.world.semimajor_au,
    phase_plan: [...args.phases]
      .sort((a, b2) => a.seq - b2.seq)
      .map((p) => ({ phase: p.phase, duration_ticks: p.duration_ticks })),
  };
}

/** Derived mission readiness — every check computed, none asserted. */
export function deriveReadiness(args: {
  budgets: Budgets;
  world: World;
  phases: MissionPhase[];
}): ReadinessCheck[] {
  const { budgets: b, world, phases } = args;
  const order: PhaseKind[] = ["mine", "refine", "replicate", "seed"];
  const seqs = order.map((k) => phases.find((p) => p.phase === k)?.seq ?? Number.POSITIVE_INFINITY);
  const chainOrdered = seqs.every((v, i) => i === 0 || seqs[i - 1] < v);
  return [
    { label: "Power margin ≥ 0", ok: b.power_margin_w >= 0, detail: `${b.power_margin_w} W (generated ${b.power_generated_w} W, draw ${b.power_draw_w} W)` },
    { label: "Refinery aboard", ok: b.counts.refinery > 0, detail: `${b.counts.refinery} refinery cell(s)` },
    { label: "Fabricator aboard", ok: b.counts.fabricator > 0, detail: `${b.counts.fabricator} fabricator bay(s)` },
    { label: "Autonomy compute floor", ok: b.compute_gflops >= SIM_MODEL.min_autonomy_gflops, detail: `${b.compute_gflops} GFLOPS (floor ${SIM_MODEL.min_autonomy_gflops})` },
    { label: "World density known", ok: world.density_g_cm3 !== null, detail: world.density_g_cm3 !== null ? `${world.density_g_cm3} g/cm3 (${world.source})` : "dossier has no density — simulation will assume" },
    { label: "Build-out chain ordered", ok: phases.length > 0 && chainOrdered, detail: phases.length ? "mine → refine → replicate → seed in sequence" : "no phases yet" },
  ];
}
