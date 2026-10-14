import { MeyEye } from "@meygod/core";
import type { MeyCultCanon } from "../cults";
import { getCultLore } from "../lore";
import MeyCultName from "./MeyCultName";
import MeyCryptoName from "./MeyCryptoName";
import MeyGlyphCard from "./MeyGlyphCard";
import Interactive from "./interactive";

export interface MeyCultSectionProps {
  cult: MeyCultCanon;
  /** Eye on the right instead of the left. */
  flip?: boolean;
  /** Position in the landing order — drives interactive/explainer rotation. */
  index?: number;
}

/**
 * Fresh explainer copy per cult, distilled from the Refined plan. Two glyph
 * cards each: how it plays, why it matters. Landing-only — the lore book
 * in lore.ts stays untouched.
 */
const EXPLAINERS: Record<string, { title: string; body: string }[]> = {
  illuminati: [
    {
      title: "Trade the cult coins",
      body: "The Bazaar exchanges all seven cult coins with live USDT prices. Our coins first — the full exchange and merch shop come later.",
    },
    {
      title: "Fees feed the Fire",
      body: "Every trade, wager, and reward opening burns a little fuel. Activity in the market is activity for MeyFire.",
    },
  ],
  masonry: [
    {
      title: "Summon, don't shop",
      body: "Alchemy forges items from templates under real conditions — time locks, meta-quest unlocks. Nothing worth holding comes free.",
    },
    {
      title: "Mods make it yours",
      body: "Upgrade the summon with tarot mods, support-gem style. The workbench also cooks recipes and settles bounties.",
    },
  ],
  way: [
    {
      title: "Every market is a mission",
      body: "Prophecy reads like a prediction market and plays like mission select. Browse, pick your question, lock your cult.",
    },
    {
      title: "Quests have locations",
      body: "Each prophecy sits somewhere. Cult dungeons are personal prophecies — side progression with your name on it.",
    },
  ],
  mandala: [
    {
      title: "One eye, every coin",
      body: "The Treasury's MeySolar shows all six balances around your center eye. Wallet on one tab, inventory on the other.",
    },
    {
      title: "You hold the keys",
      body: "Real wallet connection, real on-chain balances. Items are NFTs you actually own — cards with weight.",
    },
  ],
  cross: [
    {
      title: "Pick your operator",
      body: "The Occult is your operator screen. Spin the lore wheel, read every creed, and align with the cult that reads you back.",
    },
    {
      title: "Bonuses follow loyalty",
      body: "Four ranks per cult. Majors only where you're joined, minors anywhere — loyalty pays out in quests.",
    },
  ],
  void: [
    {
      title: "Missions, not menus",
      body: "The Atlas tracks your active quests and drops you into them. This is where the prophecy gets played, not read.",
    },
    {
      title: "Lock in or sit out",
      body: "Build, wager, cult — three seals, then the rite begins. Nothing unlocks after. Winners level up; losers feed the pot.",
    },
  ],
  god: [
    {
      title: "Build the hero",
      body: "The Pyramid sets tarot on your hero and relics in their hands. Relics decide how many tarot they can carry.",
    },
    {
      title: "First pack is free",
      body: "Open a tarot pack on the house and fan your first three. Mods only for early access — hero cards come later.",
    },
  ],
};

/**
 * MeyCultSection — one cult panel. No tablet frame: eye + title row, then
 * the interactive and fresh explainer cards alternating by section index,
 * then the CTAs. Eye side follows `flip`; module order follows `index`.
 */
export default function MeyCultSection({ cult, flip, index = 0 }: MeyCultSectionProps) {
  const lore = getCultLore(cult.id);
  const explainers = EXPLAINERS[cult.id] ?? [];
  const interactiveFirst = index % 2 === 0;

  const eye = (
    <div className="meycult-section-eye flex w-full flex-col items-center gap-3 sm:w-auto">
      <div
        className="absolute"
        style={{
          width: "320px",
          height: "320px",
          background: `radial-gradient(circle at 50% 40%, ${cult.color}14 0%, transparent 70%)`,
          filter: "blur(70px)",
        }}
        aria-hidden="true"
      />
      <div className="relative w-[220px] sm:w-full">
        <MeyEye brand={cult.eye} fluid accent={cult.color} glow={cult.color} />
      </div>
      <p
        className="relative uppercase tracking-[0.25em] text-text-muted"
        style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
      >
        Virtue · {lore.virtue}
      </p>
    </div>
  );

  const title = (
    <div
      className={`flex max-w-xl flex-col gap-4 ${flip ? "sm:items-end sm:text-right" : "sm:items-start"}`}
    >
      <div>
        <p
          className="tracking-[0.25em]"
          style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
        >
          <MeyCryptoName crypto={cult.crypto} color={cult.color} />{" "}
          <span className="uppercase text-text-muted">· {cult.verb}</span>
        </p>
        <h2 className="mt-1 text-4xl sm:text-5xl">
          <MeyCultName name={cult.name} color={cult.color} />
        </h2>
        <p className="mt-2 text-sm italic leading-relaxed text-text-muted">{lore.creed}</p>
      </div>
      <p className="text-sm leading-relaxed text-text">{cult.blurb}</p>
    </div>
  );

  const interactive = <Interactive id={cult.id} color={cult.color} />;

  const explainer = (
    <div className="flex flex-col gap-3">
      {explainers.map((e) => (
        <MeyGlyphCard key={e.title} label={e.title} color={cult.color}>
          <p className="text-xs leading-relaxed text-text">{e.body}</p>
        </MeyGlyphCard>
      ))}
    </div>
  );

  return (
    <section
      id={`cult-${cult.id}`}
      data-tint={index % 4 < 2 ? "cult" : "plain"}
      className="meycult-section relative z-10 mx-auto w-full max-w-[1200px] px-6 py-10"
      style={index % 4 < 2 ? ({ "--tint": cult.color } as React.CSSProperties) : undefined}
    >
      <div
        className={`flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-10 ${
          flip ? "sm:flex-row-reverse" : ""
        }`}
      >
        <div className="flex w-full shrink-0 flex-col gap-6 sm:w-[300px]">
          {eye}
          {interactiveFirst ? interactive : explainer}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {title}
          {interactiveFirst ? explainer : interactive}
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`/${cult.primary.slug}`}
              className="meycult-button meycult-button--accent meycult-button--md"
            >
              {lore.cta} — Enter the {cult.primary.label}
            </a>
            <a
              href={`/${cult.primary.slug}`}
              className="text-xs uppercase tracking-wider text-text-muted hover:text-text"
            >
              {cult.secondary.label} →
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
