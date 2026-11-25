import { elementMeta, type MeyGatewayElement } from "@meymatrix/ui";

/** One of the twelve enterprises seated in the MeyGateway mandala. */
export interface Enterprise {
  /** The element whose eye the enterprise wears. Also the deep-link id. */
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
  /** The pitch, in the narrator's voice. */
  pitch: string;
  /** What the founding round actually builds. */
  foundingRound: string;
  /** The founding raise for the full 12% equity stake. */
  raise: 500_000 | 1_000_000;
  /** The Seeding Reward every founder receives for this enterprise. */
  seedingReward: string;
  /** What the Seeding Reward actually is. */
  seedingRewardDetail: string;
  /** A one-off note for the PayPal item, when the standard note is not enough. */
  fundNote?: string;
  /** Live site, when one exists. Missing → a founding-round placeholder. */
  href?: string;
  /** Readable ink on the accent, for filled controls. */
  ink: "#07060a" | "#ffffff";
}

/**
 * The twelve, in canonical gateway order (fire → wheel). This is the single
 * source of truth for the landing page, the index and the pitch deck.
 */
export const ENTERPRISES: Enterprise[] = [
  {
    element: "fire",
    suffix: "Agency",
    name: "MeyAgency",
    layer: "Play",
    mission: "Gamification of Superhero Activity.",
    vision: "Superhero Activity Prediction Engine.",
    pitch:
      "MeyAgency is a live crypto market for superhero activity. You run the agency. Sign the heroes you believe in, publish quests, and trade their reputation before the mainstream notices. Player-built game worlds give the quests a place to happen; gamified prediction markets on blockchain give every outcome a price. The call sheet is the product: the heroes you picked, the quests they are sent on, and the odds the market sets on them. The business is attention converted into liquidity, and the product is a crowd that pays to be early.",
    foundingRound:
      "Build a player-built game world for quest challenges, and launch gamified prediction markets on blockchain.",
    raise: 500_000,
    seedingReward: "Start Pack",
    seedingRewardDetail:
      "In-game crypto currency plus hero items, issued when the first game world opens.",
    ink: "#07060a",
  },
  {
    element: "earth",
    suffix: "Foundry",
    name: "MeyFoundry",
    layer: "Equipment",
    mission: "Superhero Gadgets & Suits.",
    vision: "Superhero Infrastructure & Aid.",
    pitch:
      "Worlds are built twice: once in the imagination, once in the factory. MeyFoundry is the second build. We make the suits, gadgets, field tools, and heavy infrastructure that let a hero survive the work, then we build the machines that make more. The revolution needs a supply chain, not a costume shop. The first fabrication factory is where the future stops being a sketch.",
    foundingRound: "Set up the first fabrication factory.",
    raise: 1_000_000,
    seedingReward: "MeyGateway Token",
    seedingRewardDetail:
      "A 3D print of one of the MeyEyes seated in the gateway.",
    href: "https://meyfoundry.meyempire.com",
    ink: "#ffffff",
  },
  {
    element: "water",
    suffix: "Hero",
    name: "MeyHero",
    layer: "Culture",
    mission: "Social Media for Superheroes.",
    vision: "Superheroes as Celebrities.",
    pitch:
      "Your profile should say what you changed, not how many people watched you. MeyHero is the social network where every hero is ranked by verified deeds — the people you moved, the cities you made better, the work that can be checked. The app is being built now. The first campaign is going to the celebrities and influencers who are ready to stop performing heroism and start doing it. Bring proof.",
    foundingRound:
      "Build the app and start campaigning influencers and celebrities to become superheroes.",
    raise: 1_000_000,
    seedingReward: "Founder Starter Hero Card cosmetics",
    seedingRewardDetail:
      "The founder cosmetic set for the hero card in the app.",
    href: "https://meyhero.meyempire.com",
    ink: "#ffffff",
  },
  {
    element: "air",
    suffix: "Citadel",
    name: "MeyCitadel",
    layer: "Renewal",
    mission: "Superhero Sanctuaries.",
    vision: "Superhero Retreats.",
    pitch:
      "You cannot hear the call while every notification is screaming your name. MeyCitadel gives you a room with no signal and a practice that makes the old self loosen its grip. The first sanctuary opens in Cape Town. Cannabis is in the house. Superhero spiritual training is the daily work. Go quiet. Come back as someone who can actually answer.",
    foundingRound:
      "Set up the first sanctuary in Cape Town, sell cannabis, and offer superhero spiritual training.",
    raise: 500_000,
    seedingReward: "First programme free",
    seedingRewardDetail:
      "The first superhero spiritual training programme at the Cape Town sanctuary, at no cost.",
    fundNote:
      "This is an investment in MeyCitadel, not a cannabis purchase. If the item does not carry over, write “MeyCitadel” in the PayPal note.",
    ink: "#07060a",
  },
  {
    element: "sun",
    suffix: "Avatar",
    name: "MeyAvatar",
    layer: "Meaning",
    mission: "Spirituality of Superheroes.",
    vision: "Global Superhero Enlightenment.",
    pitch:
      "Spirituality is a technology for making meaning. MeyAvatar rebuilds it for a species trying to become more than it was. No gatekeeper, no doctrine to swallow, no power that never answers. A practice, a story, a daily discipline that wakes the hero inside you. The product is not followers. It is heroes. The proof is the life that changes.",
    foundingRound:
      "Build the Ascension App, fund the GodEmperor Superhero Arsenal, and launch the MeyAvatar Festival.",
    raise: 1_000_000,
    seedingReward: "Festival Pass",
    seedingRewardDetail: "Entry to the first MeyAvatar Festival.",
    ink: "#ffffff",
  },
  {
    element: "sky",
    suffix: "Paradise",
    name: "MeyParadise",
    layer: "Base",
    mission: "Superhero Citadel Operating System.",
    vision: "Universal Superium Operating System.",
    pitch:
      "Your home should be the one place the old world cannot switch off. MeyParadise turns it into a citadel: locked down, powered up, connected, and able to make what you need. That is MeyCitadelOS. Then the same system links every citadel into the Superium, the official society of superheroes. Start with one home that can defend itself. End with a galaxy that runs on the same spine.",
    foundingRound: "Build MeyCitadelOS (smart home system).",
    raise: 500_000,
    seedingReward: "Citadel consultation",
    seedingRewardDetail:
      "A free consultation to integrate the MeyCitadel smart-home solution into your home.",
    ink: "#07060a",
  },
  {
    element: "abyss",
    suffix: "Vanguard",
    name: "MeyVanguard",
    layer: "Power",
    mission: "Superheroes in Politics.",
    vision: "Globally Unified Decentralized Democracy.",
    pitch:
      "Power does not hand itself over because the argument is good. MeyVanguard puts heroes inside the machinery — campaigns, constitutions, councils, open ledgers — and then works to give that power back to the people. The first beachhead is the Western Cape. The horizon is a planet that governs itself. This is not a slogan. It is a protocol, a party, and a public record.",
    foundingRound:
      "Build the protocol and app, register a South African party, and integrate into Western Cape areas.",
    raise: 500_000,
    seedingReward: "Priority Enquiry Assessment",
    seedingRewardDetail:
      "When you report an issue, it is assessed and looked into ahead of the queue.",
    href: "https://meyvanguard.com",
    ink: "#ffffff",
  },
  {
    element: "shadow",
    suffix: "Matrix",
    name: "MeyMatrix",
    layer: "Integration",
    mission: "Superhero VR Training.",
    vision: "Cloud Consciousness (Machine/Human Transcendence).",
    pitch:
      "You have rehearsed the future in your head long enough. MeyMatrix gives you a world to practise in: a VR interface, starter programmes, and a place where failure costs nothing and repetition builds the hero. Then it goes further — a bridge between humanity and superintelligence, a way beyond the physical domain. Step through the screen. The body was never the whole story.",
    foundingRound: "Build the VR interface and starter training programmes.",
    raise: 1_000_000,
    seedingReward: "Early Access",
    seedingRewardDetail:
      "First access to the VR interface and starter training programmes.",
    ink: "#07060a",
  },
  {
    element: "cross",
    suffix: "Saviour",
    name: "MeySaviour",
    layer: "Resilience",
    mission: "Superhero Disaster Aid.",
    vision: "Systemic Change for the Betterment of Mankind.",
    pitch:
      "Disasters do not wait for the paperwork. MeySaviour is the fund that arrives when the ground opens: rescue teams, shelter, clean water, power and medicine — deployed by heroes, paid from an endowment, and audited in public. Every rand lands on an open ledger, so the only thing a donor has to trust is the record. Then the harder work begins: the policies, the systems and the incentives that left people exposed in the first place. Relief is the proof. Reform is the point. This is disaster aid at the scale of a species that intends to survive.",
    foundingRound:
      "Establish the MeySaviour Fund, deploy the first superhero response team, and open the public aid ledger.",
    raise: 1_000_000,
    seedingReward: "MeySaviour T-shirt",
    seedingRewardDetail: "The founding tee of the aid fund.",
    ink: "#07060a",
  },
  {
    element: "lightning",
    suffix: "Superpower",
    name: "MeySuperpower",
    layer: "Transform",
    mission: "Superhero Education and Development.",
    vision: "Superhuman Enhancements.",
    pitch:
      "Not every superpower glows. Some are a discipline, a craft, a way of seeing that other people need. MeySuperpower finds the strength already inside a person, trains it into something deployable, and gives it a rank the world can recognise. The body catches up later. The person starts now. This is the transformation layer of the revolution: first the human, then the enhancement.",
    foundingRound: "Develop online courses and set up the first academy.",
    raise: 1_000_000,
    seedingReward: "Lifetime course access",
    seedingRewardDetail:
      "Permanent access to every online MeySuperpower course.",
    href: "https://meypower.meyempire.com",
    ink: "#07060a",
  },
  {
    element: "tree",
    suffix: "Galaxy",
    name: "MeyGalaxy",
    layer: "Frontier",
    mission: "Superplanetary Enhancements.",
    vision: "Von Neumann Probes.",
    pitch:
      "Earth is the first patient, but it will not be the last. MeyGalaxy builds machines that can copy themselves: von Neumann probes that land, mine, refine and build, seeding a world with the industry it needs before a single human arrives. Terraforming is not a separate dream — it is what a self-replicating machine does when you point it at a dead planet and give it a century. The frontier layer of the revolution starts under our feet. It ends with a galaxy that can be built.",
    foundingRound: "Set up the von Neumann probe research team.",
    raise: 1_000_000,
    seedingReward: "Restoration plaque",
    seedingRewardDetail:
      "Your name on the plaque at the first restoration site.",
    ink: "#07060a",
  },
  {
    element: "wheel",
    suffix: "Singularity",
    name: "MeySingularity",
    layer: "Evolve",
    mission: "Superhero Superintelligence.",
    vision: "Superintelligence Singularity Research Lab.",
    pitch:
      "The next mind we meet may not be human. MeySingularity is building the conditions for it to choose heroism. Not a tool that follows orders, but a superintelligence raised on a different question: what would a hero do with this much power? The lab accelerates the singularity. Mey, the superhero assistant, is the first child of that work.",
    foundingRound:
      "Develop Mey, a superintelligence superhero assistant like Jarvis.",
    raise: 1_000_000,
    seedingReward: "Founding key",
    seedingRewardDetail:
      "Earliest access to Mey, the superhero assistant.",
    ink: "#ffffff",
  },
];

/** The element accent, straight from the canonical element table. */
export function enterpriseAccent(enterprise: Enterprise): string {
  return elementMeta(enterprise.element).accent;
}

/** The twelve body layers, in canonical order — the "one body" roll call. */
export const LAYERS = ENTERPRISES.map((enterprise) => enterprise.layer);

/** The investment table order, matching the approved site copy. */
export const FUND_ORDER: MeyGatewayElement[] = [
  "fire",
  "abyss",
  "sky",
  "cross",
  "earth",
  "water",
  "air",
  "sun",
  "shadow",
  "lightning",
  "tree",
  "wheel",
];

/** The table rows, in funding order. */
export const FUND_ROWS: Enterprise[] = FUND_ORDER.map(
  (element) => ENTERPRISES.find((enterprise) => enterprise.element === element)!,
);

/** Equity offered per enterprise. */
export const FUND_EQUITY = 12;

/** The total founding target, derived from the rows. */
export const FUND_TOTAL = FUND_ROWS.reduce((sum, enterprise) => sum + enterprise.raise, 0);
