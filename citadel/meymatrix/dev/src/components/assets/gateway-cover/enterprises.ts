import type { MeyGatewayElement } from "@meymatrix/ui";

/**
 * The twelve enterprises, vendored for print — a frozen snapshot of
 * `@meygateway/site`'s `src/lib/enterprises.ts` (canonical gateway order,
 * fire → wheel), carrying only what the paste-up prints: eye, name, Mission,
 * Vision.
 *
 * Vendored, not imported: dev assets never reach into another app's source
 * (one-way dependency: kit ← apps). Print is a snapshot anyway — if the
 * site's copy changes, reprint means re-porting by hand. Mirrors the
 * meycrucifix stage's vendored gateway copies.
 */

export interface CoverEnterprise {
  /** The element whose eye the enterprise wears. */
  element: MeyGatewayElement;
  /** The mark after the `Mey` prefix — `Agency` → `MeyAgency`. */
  suffix: string;
  /** The full enterprise name, for copy and accessible labels. */
  name: string;
  /** The layer of the body this enterprise owns. */
  layer: string;
  /** Short-term focus — the first mission. */
  mission: string;
  /** Long-term north star — decades. */
  vision: string;
}

export const COVER_ENTERPRISES: CoverEnterprise[] = [
  {
    element: "fire",
    suffix: "Agency",
    name: "MeyAgency",
    layer: "Play",
    mission: "Gamification of Superhero Activity.",
    vision: "Superhero Activity Prediction Engine.",
  },
  {
    element: "earth",
    suffix: "Foundry",
    name: "MeyFoundry",
    layer: "Equipment",
    mission: "Superhero Gadgets & Suits.",
    vision: "Superhero Infrastructure & Aid.",
  },
  {
    element: "water",
    suffix: "Hero",
    name: "MeyHero",
    layer: "Culture",
    mission: "Social Media for Superheroes.",
    vision: "Superheroes as Celebrities.",
  },
  {
    element: "air",
    suffix: "Citadel",
    name: "MeyCitadel",
    layer: "Renewal",
    mission: "Superhero Sanctuaries.",
    vision: "Superhero Retreats.",
  },
  {
    element: "sun",
    suffix: "Avatar",
    name: "MeyAvatar",
    layer: "Meaning",
    mission: "Spirituality of Superheroes.",
    vision: "Global Superhero Enlightenment.",
  },
  {
    element: "sky",
    suffix: "Paradise",
    name: "MeyParadise",
    layer: "Base",
    mission: "Superhero Citadel Operating System.",
    vision: "Universal Superium Operating System.",
  },
  {
    element: "abyss",
    suffix: "Vanguard",
    name: "MeyVanguard",
    layer: "Power",
    mission: "Superheroes in Politics.",
    vision: "Globally Unified Decentralized Democracy.",
  },
  {
    element: "shadow",
    suffix: "Matrix",
    name: "MeyMatrix",
    layer: "Integration",
    mission: "Superhero VR Training.",
    vision: "Cloud Consciousness (Machine/Human Transcendence).",
  },
  {
    element: "cross",
    suffix: "Saviour",
    name: "MeySaviour",
    layer: "Resilience",
    mission: "Superhero Disaster Aid.",
    vision: "Systemic Change for the Betterment of Mankind.",
  },
  {
    element: "lightning",
    suffix: "Superpower",
    name: "MeySuperpower",
    layer: "Transform",
    mission: "Superhero Education and Development.",
    vision: "Superhuman Enhancements.",
  },
  {
    element: "tree",
    suffix: "Galaxy",
    name: "MeyGalaxy",
    layer: "Frontier",
    mission: "Superplanetary Enhancements.",
    vision: "Von Neumann Probes.",
  },
  {
    element: "wheel",
    suffix: "Singularity",
    name: "MeySingularity",
    layer: "Evolve",
    mission: "Superhero Superintelligence.",
    vision: "Superintelligence Singularity Research Lab.",
  },
];
