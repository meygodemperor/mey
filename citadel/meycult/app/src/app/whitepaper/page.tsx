"use client";

import { MeyWordmark, MeyCryptoName, MeyCultName, MEY_CULTS } from "@meycult/core";
import SiteShell from "@/components/SiteShell";

/**
 * MeyCult Whitepaper v3 — the game canon. Oracles stake prophecies on
 * quests, play them as cults through roguelike dungeons, and split the
 * pool by vote. Replaces the v2 sweepstakes/parimutuel paper (preserved
 * in the abyss obelisk); numbers marked OPEN are decided during build.
 */

const CRYPTO_GENERATION: Record<string, string> = {
  MeyFire: "Bought, or won in quests. Never generated in-game.",
  MeyEarth: "Generated in-game (Forge work) and partner apps.",
  MeyWater: "Generated in-game (Communion rites) and partner apps.",
  MeyAir: "Generated in-game (Library study) and partner apps.",
  MeyAbyss: "Generated in-game (voting, rebirth rites) and partner apps.",
  MeySky: "Generated in-game (quest progression) and partner apps.",
  MeySun: "Generated in-game (hero play) and partner apps.",
};

const CRYPTO_PARTY: Record<string, string> = {  MeyFire: "The consuming flame — burns brightest, feeds every pool.",
  MeyEarth: "The mason's weight — steady, load-bearing stakes.",
  MeyWater: "The going current — flows between pools and people.",
  MeyAir: "The revealing wind — carries whispers, finds hidden odds.",
  MeyAbyss: "The rebirth dark — death of a stake opens another door.",
  MeySky: "The overcoming climb — stakes that level as you do.",
  MeySun: "The hero's light — the Promethean fire of play itself.",
};

/** Eye color for a coin — single-sourced from the cult canon. */
function coinColor(coin: string): string {
  return MEY_CULTS.find((c) => c.crypto === coin)?.color ?? "#FFE600";
}

export default function WhitepaperPage() {
  return (
    <SiteShell>
      <div className="relative z-10 mx-auto w-full max-w-3xl px-6 pb-20">
        <div className="mb-12 flex flex-col items-center pt-4 text-center">
          <div className="text-5xl">
            <MeyWordmark />
          </div>
          <h1
            className="mt-4 text-3xl font-light uppercase tracking-[0.1em] text-white sm:text-4xl"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Whitepaper
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Version 3.0 — the game canon
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Live on Base · Quests seeded from prediction markets
          </p>
        </div>

        <div className="space-y-10">
          <Section title="Abstract">
            <p>
              <MeyWordmark /> is a game played
              on prediction markets. You are the <strong className="text-text">Oracle</strong>.
              The market event is the <strong className="text-text">Quest</strong>,
              the real-world entities in it are the{" "}
              <strong className="text-text">Heroes</strong>, and your wager is
              the <strong className="text-text">Prophecy</strong>. Each
              prophecy stakes any amount of any of the seven cult cryptos and
              locks in the cult you play the quest with. The quest runs as a
              roguelike through that cult&apos;s dungeon; oracles build the
              quest room together, and once it fills, voting commences — the
              winning cult decides the split. Winners are paid from a
              parimutuel base (5% fee) shaped by the vote. Everything a hero
              carries is a card, every card is an NFT, and every equipped
              relic carries a tax. Seven cults, seven cult coins, one prophecy.
            </p>
          </Section>

          <Section title="1. The Table — Roles">
            <p>
              Four words carry the whole game. Learn them once and every
              system below clicks into place.
            </p>
            <div className="meycult-landing-card my-4 overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="uppercase tracking-wider text-text-muted">
                    <th className="pb-2 pr-4">Word</th>
                    <th className="pb-2">Meaning</th>
                  </tr>
                </thead>
                <tbody className="text-text-muted">
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 font-bold text-text">Oracle</td>
                    <td className="py-2">You. The player. The one who foresees and wagers.</td>
                  </tr>
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 font-bold text-text">Quest</td>
                    <td className="py-2">A market event — the dungeon run. Seeded from real prediction markets, skinned by the cults.</td>
                  </tr>
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 font-bold text-text">Heroes</td>
                    <td className="py-2">The entities inside the event — people, nations, teams, cryptos, corporations. They walk the dungeon, not you.</td>
                  </tr>
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 font-bold text-text">Prophecy</td>
                    <td className="py-2">Your wager on a quest: a stake plus a locked cult. One prophecy, one run.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="2. The Prophecy — How You Play">
            <p>
              On each event, a prophecy is your wager on the quest — and the
              wager enters you into the game that decides how much you win or
              lose. A prophecy has two parts, both chosen up front:
            </p>
            <p>
              <strong className="text-text">The stake.</strong> Any amount of
              any of the seven cryptos (§3). Different cult coins ride the same
              rails with their own party-effect flavor — fire consumes, water
              flows, air reveals.
            </p>
            <p>
              <strong className="text-text">The cult.</strong> Each prophecy
              chooses which cult you play the quest with — and the choice
              locks at wager. No switching mid-run, no personal stats: every
              oracle plays the same cult game, and the cult&apos;s dungeon,
              items, and blessings are identical for all who chose it.
            </p>
          </Section>

          <Section title="3. The Seven Cryptos">
            <p>
              One cult coin per cult.               All seven trade freely against each other
              on-chain — but each is born in its own way.{" "}
              <MeyCryptoName crypto="MeyFire" color={coinColor("MeyFire")} />{" "}
              <strong className="text-text">
                is the only cult coin tied to real currency: it can only be
                bought, or won in quests.
              </strong>{" "}
              The other six generate through play and partner apps.
            </p>
            <div className="meycult-landing-card my-4 overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="uppercase tracking-wider text-text-muted">
                    <th className="pb-2 pr-4">Cult coin</th>
                    <th className="pb-2 pr-4">Cult</th>
                    <th className="pb-2 pr-4">Born</th>
                    <th className="pb-2">Flavor</th>
                  </tr>
                </thead>
                <tbody className="text-text-muted">
                  {MEY_CULTS.map((c) => (
                    <tr key={c.id} className="border-t border-line/40">
                      <td className="py-2 pr-4 font-bold text-text">
                        <MeyCryptoName crypto={c.crypto} color={c.color} />
                      </td>
                      <td className="py-2 pr-4">
                        <MeyCultName name={c.name} color={c.color} />
                      </td>
                      <td className="py-2 pr-4">{CRYPTO_GENERATION[c.crypto]}</td>
                      <td className="py-2">{CRYPTO_PARTY[c.crypto]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="4. The Quest — Roguelike, Then Vote">
            <p>
              The quest plays like a roguelike. Your hero enters with the
              items it already carries — loadouts are fixed per hero and
              identical for every oracle, so the run is decided by the
              dungeon and your votes, never by grinding stats. Each cult runs
              its own dungeon with its own rooms, items, and blessings.
            </p>
            <p>
              Every oracle&apos;s run builds the quest&apos;s room. When
              enough prophecies have entered and the room reaches its
              threshold (thresholds OPEN — tuned during playtest),{" "}
              <strong className="text-text">voting commences on what the
              quest does</strong>. At the end, the winning cult decides the
              split.
            </p>
            <p>
              <strong className="text-text">Settlement is hybrid:</strong> a
              parimutuel base — winners split the losing pool after a flat 5%
              fee, the house never taking market risk — shaped by the winning
              cult&apos;s voted split. (Vote mechanics and split formulas:
              OPEN — decided during playtest.)
            </p>
          </Section>

          <Section title="5. Items, Blessings & Tax — Everything Is Cards">
            <p>
              In the course of a quest the hero gains new items and blessings.
              They stay the same for every oracle playing that cult — but
              cults differ from each other, so an Illuminati relic is not a
              Masonry template. All things are cards.
            </p>
            <p>
              <strong className="text-text">Every item is an NFT</strong> —
              and the full equipped set on a hero is itself an NFT. A cult can
              grant items to its heroes from its members&apos; holdings before
              a run.
            </p>
            <p>
              <strong className="text-text">Every equipped item carries a
              tax</strong> — a fixed cut of that oracle&apos;s winnings per
              item, tiered by rarity (tiers OPEN — tuned during playtest).
              Power has a price, and the price is printed on the card.
            </p>
          </Section>

          <Section title="6. The Seven Domains">
            <p>
              Each cult owns a primary and a secondary part of the game — the
              rooms where its coin, cards, and votes carry weight.
            </p>
            <div className="meycult-landing-card my-4 overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="uppercase tracking-wider text-text-muted">
                    <th className="pb-2 pr-4">Cult</th>
                    <th className="pb-2 pr-4">Primary</th>
                    <th className="pb-2">Secondary</th>
                  </tr>
                </thead>
                <tbody className="text-text-muted">
                  {MEY_CULTS.map((c) => (
                    <tr key={c.id} className="border-t border-line/40">
                      <td className="py-2 pr-4 font-bold text-text">
                        <MeyCultName name={c.name} color={c.color} />
                      </td>
                      <td className="py-2 pr-4">
                        {c.primary.label}{" "}
                        <span className="text-text-muted/70">/{c.primary.slug}</span>
                      </td>
                      <td className="py-2">{c.secondary.label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="7. Where Quests Come From">
            <p>
              Quests are seeded automatically from prediction markets via the
              AI extraction pipeline (events, binary outcomes, heroes,
              odds, volume, close dates — carried over from v2), then skinned
              by the cults: the same market event plays as seven different
              dungeons depending on the prophecy&apos;s locked cult.
              Hand-authored and community-submitted quests join the board as
              the cults grow it.
            </p>
          </Section>

          <Section title="8. Chain & Custody">
            <p className="mb-2">
              <strong>Network:</strong> Base L2. The custodial treasury holds
              escrow, pays winners, and executes redemptions while the game
              is in early access.
            </p>
            <div className="meycult-landing-card my-3 overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="uppercase tracking-wider text-text-muted">
                    <th className="pb-2 pr-4">Contract</th>
                    <th className="pb-2 pr-4">Standard</th>
                    <th className="pb-2">Role</th>
                  </tr>
                </thead>
                <tbody className="text-text-muted">
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 text-text">Cult coins (×7)</td>
                    <td className="py-2 pr-4">ERC-20</td>
                    <td className="py-2">Prophecy stakes · freely tradable</td>
                  </tr>
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 text-text">Item cards</td>
                    <td className="py-2 pr-4">ERC-1155</td>
                    <td className="py-2">Hero loadouts, blessings, grants</td>
                  </tr>
                  <tr className="border-t border-line/40">
                    <td className="py-2 pr-4 text-text">Quest escrow</td>
                    <td className="py-2 pr-4">Custodial</td>
                    <td className="py-2">Holds pools, pays voted splits</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="9. Sweepstakes Shell">
            <p>
              <MeyWordmark /> keeps the v2 sweepstakes posture: free entry paths
              (daily faucet, mail-in) keep the game playable where paid
              wagering is restricted, and the paid lane runs through{" "}
              <MeyCryptoName crypto="MeyFire" color={coinColor("MeyFire")} />.
              The boundary between free and paid lanes — and every redemption
              rule — ships with independent counsel sign-off before
              real-money launch. This is not legal advice.
            </p>
          </Section>

          <Section title="10. Roadmap">
            <div className="space-y-4">
              <PhaseCard
                phase="1"
                title="Prophecy loop"
                details="Seven cult coins, locked-cult wagering, parimutuel base settlement on Base. The table is set."
              />
              <PhaseCard
                phase="2"
                title="Dungeons"
                details="Per-cult roguelike runs with fixed hero loadouts, rooms built by oracles, threshold voting, winning-cult splits."
              />
              <PhaseCard
                phase="3"
                title="Cards"
                details="Item and blessing NFTs, fixed tax tiers, cult-to-hero grants. Everything is cards."
              />
              <PhaseCard
                phase="4"
                title="Mainnet rite"
                details="Audit, multisig treasury, counsel sign-off, and the Unveil — seven cults, one prophecy."
              />
            </div>
          </Section>

          <Section title="11. Risks">
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-text-muted">
              <li><strong className="text-text">Regulatory:</strong> paid wagering plus tradable cult coins is stricter territory than v2 sweeps. Counsel gates mainnet.</li>
              <li><strong className="text-text">Custodial:</strong> the treasury holds escrow during early access.</li>
              <li><strong className="text-text">Contracts:</strong> unaudited until the mainnet rite.</li>
              <li><strong className="text-text">Design OPENs:</strong> thresholds, vote mechanics, split formulas, tax tiers — all tuned in playtest, all subject to change.</li>
              <li><strong className="text-text">Operational:</strong> solo developer, bus factor 1.</li>
            </ul>
          </Section>

          <Section title="12. Disclaimer">
            <blockquote className="border-l-2 border-line pl-4 text-xs italic leading-relaxed text-text-muted">
              THIS WHITEPAPER IS FOR INFORMATIONAL PURPOSES ONLY. IT DOES NOT
              CONSTITUTE AN OFFER TO SELL, A SOLICITATION OF AN OFFER TO BUY,
              OR A RECOMMENDATION OF ANY SECURITY, TOKEN, OR FINANCIAL
              INSTRUMENT. NOTHING HEREIN IS LEGAL ADVICE. COMPLY WITH ALL
              APPLICABLE LAWS IN YOUR JURISDICTION.
            </blockquote>
          </Section>

          <Section title="13. Conclusion">
            <p>
              Oracle, quest, heroes, prophecy. Stake a coin, lock a cult,
              walk the dungeon, build the room, vote the split. The market was
              always a temple — now it has seven doors.
            </p>
            <p
              className="mt-3 text-center text-lg font-bold"
              style={{
                fontFamily: "var(--font-logo)",
                color: "var(--color-accent)",
                textShadow: "0 0 12px rgba(255,230,0,0.35)",
              }}
            >
              Welcome to the Cult. Your quest awaits.
            </p>
          </Section>
        </div>
      </div>
    </SiteShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2
        className="mb-4 text-lg font-light uppercase tracking-[0.08em] text-white"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        {title}
      </h2>
      <div className="space-y-2 text-sm leading-relaxed text-text-muted">{children}</div>
    </div>
  );
}

function PhaseCard({ phase, title, details }: { phase: string; title: string; details: React.ReactNode }) {
  return (
    <div className="meycult-landing-card p-5">
      <div className="mb-2 flex items-center gap-3">
        <div
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
          style={{
            backgroundColor: "var(--color-surface)",
            border: "2px solid var(--color-accent)",
            color: "var(--color-accent)",
          }}
        >
          {phase}
        </div>
        <h3
          className="text-sm font-bold uppercase tracking-wider text-white"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {title}
        </h3>
      </div>
      <p className="text-xs leading-relaxed text-text-muted">{details}</p>
    </div>
  );
}
