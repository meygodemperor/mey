"use client";

/**
 * LeagueIntroductionDeck — MeyHero League first-gathering presentation.
 * Mounts the kit MeySlideshow (extracted from the MeyGateway deck) with
 * the session-1 flow: cover → what this is → tonight's shape → introduce
 * → game slot (TBD) → dilemmas → life/community problems → forward look
 * → closing hero move. Living draft — game, intro prompt wording and
 * creed lines are placeholders to refine with the owner.
 */
import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MeyEye, MeySlideshow, MeyTag, MeyWordmark, type MeySlide } from "@meymatrix/ui";

const CENTER = "mx-auto flex w-full max-w-[880px] flex-col items-center text-center";
const KICKER = "font-label text-[0.62rem] font-bold tracking-[0.22em] uppercase";
const H = "m-0 font-heading font-bold leading-[0.98] tracking-[-0.02em] text-balance";
const LEDE = "m-0 max-w-[52ch] text-[1.02rem] leading-[1.65]";
const dim = { color: "var(--mey-text-muted)" } as const;

const LIFE_CHIPS = ["Work pressure", "Family", "Money", "Habits", "Fear", "Loneliness", "Grief", "Something unnamed"];
const FORWARD_CHIPS = [
  "A neighbour living alone",
  "Someone carrying too much",
  "A queue that needs fairness",
  "A kid who needs a hand",
  "The man at your gate",
  "A thank-you you owe someone",
  "Add yours",
];

const COMMUNITY_CHIPS = [
  "Streetlight out on a walking route",
  "Dirty park corner",
  "An elderly neighbour living alone",
  "Taxi-queue chaos",
  "A broken tap everyone uses",
  "Add yours",
];

const DILEMMAS = [
  {
    id: "dilemma-taxi",
    label: "Dilemma — taxi queue",
    title: "The bag-snatch at the taxi queue",
    body: "A bag is snatched right in front of you. You’re already late for work. What do you do?",
    choices: ["Jump in", "Shout + pull others in", "Get help, stay back", "Not my risk"],
  },
  {
    id: "dilemma-gate",
    label: "Dilemma — the man at your gate",
    title: "The man at your gate",
    body: "A homeless man knocks at your gate asking for help — food, money, a shower, work. Your family is inside. What do you do?",
    choices: ["Give food at the gate", "Give money", "Invite him in to eat or shower", "Point him to the shelter", "Give nothing"],
  },
  {
    id: "dilemma-assistant",
    label: "Dilemma — rude shop assistant",
    title: "The rude shop assistant",
    body: "At the till, the assistant mocks a customer who seems mentally disabled. The queue goes silent. What do you do?",
    choices: ["Say something in the moment", "Complain to the manager after", "Stand with the customer quietly", "Nothing — not my place"],
  },
  {
    id: "dilemma-robot",
    label: "Dilemma — child at the robot",
    title: "The kid begging at the robot",
    body: "A child is begging at your window at the robot. His mother sits right there, watching. What do you do?",
    choices: ["Give money anyway", "Buy food instead", "Give nothing — talk to the mother first", "Drive on"],
  },
];

/** Original cover eye size (240px max) — sits above every content slide's title. */
function LeagueEye() {
  return (
    <span className="mb-5 block w-[min(52vw,240px)]" aria-hidden="true">
      <MeyEye element="water" crop fluid label="MeyHero water eye" />
    </span>
  );
}

function DilemmaSlide({ title, body, choices }: { title: string; body: string; choices: string[] }) {
  return (
    <div className={CENTER}>
      <LeagueEye />
      <p className={KICKER} style={{ color: "var(--mey-accent)" }}>What would you do?</p>
      <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>{title}</h2>
      <p className={`${LEDE} mt-5`} style={dim}>{body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {choices.map((c) => (
          <MeyTag key={c} variant="outline">{c}</MeyTag>
        ))}
      </div>
      <p className="mt-6 text-sm" style={dim}>Call it out loud — then defend it. Pass is fine too.</p>
    </div>
  );
}

export function LeagueIntroductionDeck() {
  const router = useRouter();

  // Memoized: MeySlideshow's hash sync reacts to slide identity — a fresh
  // array per render fed the replaceState rate-limit loop.
  const slides: MeySlide[] = useMemo(
    () => [
    {
      id: "cover",
      label: "Cover",
      content: (
        <div className={CENTER}>
          <p className={KICKER} style={dim}>Boston · Bellville · Cape Town</p>
          <span className="mt-6 block w-[min(52vw,240px)] md:w-[clamp(380px,52vh,680px)]" aria-hidden="true">
            <MeyEye element="water" crop fluid label="MeyHero water eye" />
          </span>
          <MeyWordmark element="water" className="mt-6 justify-center text-[clamp(2rem,6vw,3.6rem)] md:text-[clamp(3rem,7vw,5.25rem)]" />
          <span
            className="mt-1 inline-block border px-3 py-[2px]"
            style={{
              borderColor: "var(--mey-accent)",
              background: "var(--mey-accent)",
              color: "var(--mey-accent-ink)",
            }}
          >
            <span
              className="font-heading text-[clamp(1.3rem,3.2vw,2.1rem)] font-semibold tracking-[0.38em] uppercase md:text-[clamp(2rem,4vw,3rem)]"
              style={{ marginRight: "-0.38em" }}
            >
              League
            </span>
          </span>
          <p className="mt-6 text-[1.05rem] font-semibold" style={{ color: "var(--mey-accent)" }}>
            Become the hero of your own life
          </p>
          <p className="mt-2 text-sm" style={dim}>First gathering · Founding circle now forming</p>
        </div>
      ),
    },
    {
      id: "what",
      label: "What this is",
      content: (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>What this is</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>A community of heroes, working together</h2>
          <p className={`${LEDE} mt-6`} style={dim}>
            We meet every few weeks to get better at being heroes — and to go and do good for our
            communities and the people in our lives. We talk through the things that make it hard to
            be a hero, and the tough times we’re going through. We play games and back each other. Crew
            feel, open to all.
          </p>
          <p className="mt-8 max-w-[46ch] text-[1.05rem] font-semibold leading-[1.6]">
            No one is coming to save the hero. The hero saves himself — but he does not go it alone.
          </p>
        </div>
      ),
    },
    {
      id: "tonight",
      label: "Tonight’s shape",
      content: (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>Tonight</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>How the night runs</h2>
          <ol className="m-0 mt-8 flex list-none flex-col gap-3 p-0 text-left text-[1.05rem] leading-[1.6]">
            <li><strong>1 · Introduce</strong> — light, no life stories required</li>
            <li><strong>2 · Game</strong> — seated, phones + screen, everyone plays</li>
            <li><strong>3 · Talk</strong> — prompted dilemmas and real problems, in our lives and our streets</li>
            <li><strong>4 · Close</strong> — this week’s hero move, spoken out loud</li>
          </ol>
          <p className="mt-8 text-sm" style={dim}>Passing is always allowed. What’s shared here stays here.</p>
        </div>
      ),
    },
    {
      id: "introduce",
      label: "Introduce yourself",
      content: (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>Introduce yourself</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>Your name — and what’s on your mind</h2>
          <p className={`${LEDE} mt-6`} style={dim}>
            One thing on your mind right now, or one thing you want to get better at.
            Thirty seconds is plenty. Passing is fine too.
          </p>
        </div>
      ),
    },
    {
      id: "game",
      label: "The game",
      content: ({ goToIndex }) => (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>Game time</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>The game slot</h2>
          <p className={`${LEDE} mt-6`} style={dim}>
            Seated, screen + phones, everyone plays. The game itself is still being chosen —
            this screen becomes its title and rules.
          </p>
          <button
            type="button"
            onClick={() => goToIndex(5)}
            className="mt-8 cursor-pointer border px-5 py-2.5 font-label text-[0.62rem] font-bold tracking-[0.18em] uppercase"
            style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}
          >
            On to the dilemmas →
          </button>
        </div>
      ),
    },
    ...DILEMMAS.map((d) => ({
      id: d.id,
      label: d.label,
      content: <DilemmaSlide title={d.title} body={d.body} choices={d.choices} />,
    })),
    {
      id: "problems",
      label: "Problems — life & community",
      content: (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>Talk it out</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>What’s in the way?</h2>
          <p className={`${LEDE} mt-5`} style={dim}>
            Pick one — in your life, or out on your street.
          </p>
          <p className={`${KICKER} mt-7`} style={dim}>In our lives</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {LIFE_CHIPS.map((c) => (
              <MeyTag key={c} variant="outline">{c}</MeyTag>
            ))}
          </div>
          <p className={`${KICKER} mt-7`} style={dim}>In our community</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {COMMUNITY_CHIPS.map((c) => (
              <MeyTag key={c} variant="outline">{c}</MeyTag>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: "forward",
      label: "Forward look",
      content: (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>Look forward</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>Where’s a hero move waiting for you this week?</h2>
          <p className={`${KICKER} mt-8`} style={dim}>Look for</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {FORWARD_CHIPS.map((c) => (
              <MeyTag key={c} variant="outline">{c}</MeyTag>
            ))}
          </div>
          <p className="mt-6 text-sm" style={dim}>
            One of these — or your own. At the taxi rank, at home, on your street, at work.
            No memory required: just the week ahead of you.
          </p>
        </div>
      ),
    },
    {
      id: "closing",
      label: "Closing — this week’s hero move",
      content: (
        <div className={CENTER}>
          <LeagueEye />
          <p className={KICKER} style={{ color: "var(--mey-accent)" }}>Close</p>
          <h2 className={`${H} mt-4 text-[clamp(1.9rem,4.5vw,3.4rem)]`}>This week, to be more heroic, I will…</h2>
          <p className={`${LEDE} mt-6`} style={dim}>
            One sentence each. Out loud. That’s your first mission — see you next circle to
            report back.
          </p>
          <p className="mt-8 max-w-[46ch] text-[1.02rem] font-semibold leading-[1.6]">
            No one is coming to save the hero. The hero saves himself — but he does not go it alone.
          </p>
          <p className="mt-4 text-sm" style={dim}>MeyHero League · Founding circle now forming</p>
        </div>
      ),
    },
    ],
    [],
  );

  return (
    <MeySlideshow
      fullscreen
      headerMode="none"
      // Transparent root: the app shell's composite HeroStage (night sky)
      // shows through the deck instead of the kit's solid surface fill.
      style={{ background: "transparent" }}
      slides={slides}
      label="MeyHero League — introduction"
      exitLabel="Exit presentation"
      onExit={() => router.push("/")}
      brand={
        <Link href="/" className="inline-flex min-w-0 items-center gap-3 no-underline" aria-label="MeyHero — back to the site">
          <MeyWordmark element="water" className="text-[1rem]" />
          <span className="font-label text-[0.53rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
            League introduction
          </span>
        </Link>
      }
    />
  );
}
