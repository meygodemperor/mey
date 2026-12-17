# MeyVanguard v2 — Full Build Plan

**Status:** ratified plan, 2026-12-17. This file is the single source of truth for
the MeyVanguard rewrite. It is written to be executed by a build agent that has
**no access to the founding conversation** — every decision the founder made is
recorded here. Do not act on the old README's description of the app; this plan
supersedes it. When this plan and any older doc disagree, this plan wins.

Provenance: founder interview 2026-12-17 (decision log §2), planning pass same
day. Working draft of the interview sits in the agent drawer
(`/mey/abyss/opencode/meyvanguard-rewrite-plan.md`) — history only, not
authoritative.

---

## How to execute this plan (read first)

- Open the session under `/mey/citadel`. Load the root skills:
  `@meykit-architecture`, `@mey-brand-law`, `@mey-pwa-sync`,
  `@mey-verify-loop`, `@mey-agent-drawer`; load `@mey-git-gate` before any
  commit and `@mey-deploy-release` only at the deploy gate.
- Consult the **meymatrix MCP** (`tools.meymatrix.*`) before writing or naming
  any UI — it derives components/themes/tokens from `mey.manifest.mjs` and
  cannot drift. New UI components go through its approval-gated generators.
- Build phases **0 → 12 in order** (§11). Each phase ends with: scoped
  typecheck green, a local commit at the task boundary (git gate: scoped
  `feat(meyvanguard):` / `feat(meymatrix/<pkg>):`, never push), and for
  anything visual — screenshots **during** design, both modes, desktop and
  390px (root law: a design never screenshot during creation is not done).
- **Founder gates** are marked `⚠️ FOUNDER`. Build right up to them; never
  guess past them (§13).
- Verification is feedback-first and scoped: `pnpm --filter @meyvanguard/app
  typecheck`, `node scripts/check-routes.mjs`, `pnpm --filter @meymatrix/ui
  test` when kit engines touched, kit `gen:check` when the manifest changes.
  Never bare `pnpm -r`, never `build`, never Playwright, never `pkill`, never
  touch running dev servers. Long checks → background.
- Dev server: `node scripts/dev.mjs start vanguard` (Node 24 via
  `nvm use 24.18.0`), detached/background, one status check later. Stop it at
  handoff.
- This is **Next.js 16.3.8 + React 19.3.1, not the Next.js you know**: read
  `node_modules/next/dist/docs/` before writing code; heed deprecation
  notices; keep the agent-rules block committed.
- Naming law: full `Mey` prefix on every surface (MeyVanguard, MeyMatrix,
  MeyAvatar, MeySuperpower, MeySaviour, MeyGateway…). Never a bare brand noun
  in new copy, code comments, commits, or UI text.

---

## 1. Mission

MeyVanguard v1 is a **liquid-democracy platform for the South African
public**: anyone registers, accepts the constitution core, and gets a voice on
matters that connect to them — weighted by real relevance. A concern becomes
an opportunity to help; a collective question becomes a weighted vote; a passed
vote becomes a mandate with a named owner who executes it; everything is
recorded in the open.

MeyGateway (meyempire.com — the canonical twelve-enterprise registry,
`citadel/meygateway/src/lib/enterprises.ts`) seats MeyVanguard at **abyss /
layer Power**: mission "Superheroes in Politics", vision "Globally Unified
Decentralized Democracy". The gateway's founding round names party
registration and Western Cape integration; the founder's sequencing for this
build is **platform first, open to the SA public**, with party registration
and any geographic beachhead as later tracks (Q13, §8.13).

The kit-market principle governs the architecture: **every general system
lives in the kit once, and any app can use it natively** (§3). This build adds
four kit systems and consumes them like any other app would.

---

## 2. Founder decision log (2026-12-17)

1. **Constitution:** keep the core, renegotiate the rest clause by clause
   (§10.2). Not verbatim, not discarded.
2. **Avatar clauses (9–11 etc.):** **symbolic for now.** No in-app dictator
   powers are built. Operational needs (moderation, seeding) are ordinary
   app-admin roles, explicitly separate from the Avatar office (§8.7).
3. **Primary job of v1:** the **liquid democracy platform** (the decision
   engine), not a party machine, not a manifesto site, not a neighbourhood-ops
   tool.
4. **First user:** open to the **South African public** from day one.
5. **Vote weighting:** clause 30's 1–100 weighting **from day 1**,
   transparent per voter (§8.1).
6. **After a vote passes:** mandate + execution tracking in-platform (§8.5).
7. **Proposal rights:** anyone, instantly. No Academy gating.
8. **Call vs Council:** **two different systems that integrate.** Someone can
   simply ask for help — no vote needed. Votes arise when something collective
   arises. Neither is subordinate.
9. **Seven seats:** keep **7 as the total**, keep the seven names/elements;
   the founder redefined what each seat *means* (§7). Several seats change
   jobs materially (Sword, Academy, Call).
10. **Vocabulary:** keep the Mey words, standardised across all apps —
    grammar for the "fantasy superior" self *and* grounded in real functions.
    MeyGateway's twelve-enterprise registry is the source of truth; the
    superseded older naming generation is **discontinued — zero references,
    verify by grep**. Deliverable: an explicit lexicon (§10.1).
11. **Academy:** not MeyVanguard-private. Build it **once, generally, in the
    kit**; MeyVanguard is the first consumer; the canonical future home is
    MeySuperpower (lightning / Transform — education & development).
12. **Kit market:** "make everything general live in the kit, so anything can
    connect to anything — the integrations are native." This build adds
    general systems (§5); MeyAvatar's systems are extraction candidates on a
    follow-up track (§6).
13. **Sword:** the founder's own redefinition — the Sword is **your own
    account/record** (voting power, what you're helping with, public profile +
    private stuff). The platform-wide ledger lives in the **Council archive**.

---

## 3. The kit market — principle and rules

**Principle:** a system that more than one app could use is built once in the
kit and consumed natively. Integration cost is near zero because kit systems
follow the same rules the build agent already knows (`workspace:*`,
`transpilePackages`, `@meymatrix/supabase` as the only pipe, `@meymatrix/auth`
as the only account owner).

**Rules for a kit system:**

- Split by kind: **pure engines** (TypeScript types + deterministic
  functions, zero React, zero data fetching) live in their own small packages;
  **presentational React** lives in `@meymatrix/ui` areas registered in the
  manifest via the meymatrix MCP. Data never lives in the kit — apps own
  tables through `@meymatrix/supabase`, app-prefixed (`meyvanguard_*`), shared
  `mey_*` only when a cross-app need is real and ratified.
- Engines must be deterministic and unit-tested (MeyAvatar's
  `quest-engine.test.ts` is the precedent). Any tunable constants ship as a
  **named, versioned policy** (e.g. `WEIGHT_POLICY_V1`), never magic numbers.
- One implementation per component, voiced by theme packs, `mey_pack_check`
  green in both modes before a kit UI change is done.
- Kit never imports apps; apps never import each other.

---

## 4. Kit inventory — consumed as-is

| Package | What MeyVanguard uses it for |
|---|---|
| `@meymatrix/ui` | MeyShell + `theme="struggle"` (abyss-voiced, dark-first), MeyAxialNav (seven-eye bar), eyes/emblems/wordmark, feedback, fabs (wallpaper-inset law), map area (place display), explorer entries for new kit components |
| `@meymatrix/auth` | signUp/signIn/signOut + session helpers — the only account owner; register flow adds the constitution-core acceptance + birth-year capture in-app, on top of auth |
| `@meymatrix/supabase` | The only Supabase pipe — every read/write |
| `@meymatrix/pwa` | Offline-first shell, service worker (`public/sw.js`, bump `VERSION` per release), guarded prefixes for logged-in routes, push/notify |
| `@meymatrix/font` | Fonts as today |
| `@meymatrix/editor` | **Out of v1 critical path** (matter bodies and posts are plain text in v1); note as optional future |

Do not import removed generations — only current `@meymatrix/*` packages.

---

## 5. New kit systems — built in this program

Four small engine packages (auto-join the workspace via the `meymatrix/*`
glob) plus four UI areas in `@meymatrix/ui`. Each engine package: `package.json`
extending `tsconfig.base.json`, strict TS, an index export, a README, and unit
tests. Each UI area: components registered through the meymatrix MCP
generators, voiced for the existing theme packs, `pack_check` green both modes.

### 5.1 `@meymatrix/gov` — the liquid-democracy engine

The heart of the build. Pure TS; zero data access; zero React.

- `types.ts` — `Matter`, `MatterType`, `AuthorityBasis`, `VoteCast`,
  `DelegationEdge`, `WeightFactors`, `TallyResult`, `QuorumResult`,
  `ArchivalSnapshot`, `MandateState`.
- `policy.ts` — `WEIGHT_POLICY_V1` constants (§8.1) and
  `computeWeight(matter, voterEvidence) → WeightFactors`.
- `delegate.ts` — resolve the delegation graph at close time: transitive,
  cycle-safe (cycle members' weight recorded unused — clause 32.3),
  revocation-aware (edges live only if `revoked_at` is null at close),
  direct-vote-overrides-delegation, per-issue / per-topic / per-scope edges.
- `tally.ts` — quorum + threshold evaluation per matter type (§8.2), outcome,
  and the canonical `ArchivalSnapshot` builder (per-vote rows with weight
  breakdown and `cast_via`).
- `hash.ts` — canonical JSON serialization + SHA-256 snapshot hash + per-scope
  hash chain (each decision's snapshot links the previous decision hash in
  the same scope chain).
- Tests mandatory: weight math, delegation chains/cycles/revocation, tally
  thresholds, hash-chain verification.

**UI area `ui/src/gov/`** (names final after MCP lookup): `MeyMatterCard`,
`MeyTallyBar`, `MeyQuorumMeter`, `MeyDelegatePicker`, `MeyWeightExplorer`,
`MeyArchiveTimeline`. Presentational only — props in, callbacks out.

Future consumers: MeyEmber's `/council` votes, any app that decides together.

### 5.2 `@meymatrix/ledger` — open-record primitives

- `types.ts` — `LedgerEntry`, `LedgerScope` (`person | agency | alliance |
  global`), `LedgerQuery`.
- Pure helpers: entry hashing, chain verify, JSON/CSV export shaping.
- **UI area `ui/src/ledger/`**: `MeyLedgerTimeline`, `MeyLedgerEntryCard`.

Consumed by the gov archive (decisions), acts, treasury movement records.
Future consumers: MeyEmber's fund ledger, MeySaviour's public aid ledger
(cross / Resilience — "every rand lands on an open ledger").

### 5.3 `@meymatrix/works` — the opportunities system

The general shape of "someone needs help / someone offers a task, people
answer it" — the founder's Call.

- `types.ts` — `Opportunity` (kind: help-request | task | concern), status
  flow (`open → claimed → in_progress → done | closed`), urgency,
  needed-by, place/scope refs, spawn links (`source_issue_id`,
  `spawned_opportunity_ids`), `Responder`, `OpportunityUpdate`.
- Pure helpers: status transition validation, relevance linking
  (opportunity ↔ matter), responder rollups.
- **UI area `ui/src/works/`**: `MeyOpportunityCard`, `MeyCallBoard`,
  `MeyRespondControl`.

Future consumers: MeySaviour (disaster-aid requests), MeyAgency (quests) —
this is exactly why it is a kit system and not a private table pile.

### 5.4 `@meymatrix/academy` — the guidance library

- `types.ts` — `Guide` (id namespaced `meyvanguard/<slug>`, title, summary,
  minutes, `kind: guide | reference`, body blocks, `surfaces: string[]`,
  `tags: string[]`, `clauseRefs?: number[]`, version), `ContextMatch`
  (surfaces+tags matching), `Dossier` (compiled matter explainer), `Progress`.
- Pure helpers: context matching (which guides are relevant to a matter /
  opportunity / control), dossier assembly contract.
- **UI area `ui/src/academy/`**: `MeyAcademyGuideList`, `MeyAcademyCard`,
  `MeyAcademyContextCard`, `MeyAcademyDossier`, `MeyAcademyProgress`.

App-owned content registries versioned in git (MeyVanguard's in §10.3);
progress in app-prefixed tables via `@meymatrix/supabase`. No gating anywhere.
The type surface deliberately leaves room for the full learning engine
(attempts/mastery/reviews/certificates) whose canonical home is MeySuperpower;
the existing workspace learning app is prior art to mine, never to import.

---

## 6. MeyAvatar extraction roadmap — follow-up track, NOT this build

Founder direction: MeyAvatar's general systems should become kit systems "so
anything can connect to anything." Scoped as its own program after MeyVanguard
v1 ships — recorded here so it is not lost. **Do not start it inside this
build.**

Candidates, interface-first (types + presentational components move; tables
stay app-prefixed unless a cross-app need is ratified):

| MeyAvatar system | Kit candidate | Notes |
|---|---|---|
| `quest-engine.ts` (+tests) | `@meymatrix/quests` | strongest candidate — already deterministic and tested |
| journals (markdown entries, day, eye) | `@meymatrix/journal` | consumers: MeyAvatar Enlighten, MeyEmber classes notes, MeyVanguard matter journals |
| transcend daily board (houses, gates, grades) | `@meymatrix/board` | practice/discipline boards; consumers: MeyAvatar, MeySuperpower training, MeyEmber classes |
| `mandala.ts` (word maps) | ui area or `@meymatrix/mandala` | creative system |
| `skill-graph.ts` | `@meymatrix/skills` | pairs with academy |
| `seat-state.ts` | merge patterns into `@meymatrix/auth` | session/seat state conventions |
| `ai/` + `mcp/` | deferred | tied to the MeySingularity assistant track |

Rules: MeyAvatar keeps working at every step (additive, no big-bang); each
extraction is its own task with its own verify loop; the meyavatar MCP tools
keep answering from the same data.

---

## 7. Product — the loop and the seven seats

```
concern raised ──► Call opportunity (anyone can act, no vote needed)
                       │
       heroes answer (often via their local Agency crew;
       Agencies coordinate via Alliance)
                       │
       a collective question arises ──► Council matter
       (propose instantly · vote / delegate / AI-proxy · weight 1–100)
                       │
       passed ──► mandate owner executes (linked Call opportunities + acts)
                       │
       recorded: Council archive (public, hash-chained)
       + your Sword record (the personal slice)
       Academy guidance alongside, in context, throughout
```

Invariants: browsing is public, acting needs an account; the platform decides
matters raised **on it** and never simulates or replaces a state election
(clause 29 absolute — banner on the propose form); no advertising anywhere,
ever (clause 50 entrenched); open-source/forkable posture stays a published
principle (clause 34).

The seven seats keep their names, elements and the axial nav order
(sun · earth · sky · abyss · water · air · fire). They are MeyVanguard-internal
functions wearing the seven core eyes; they do not claim to be gateway
enterprises.

### ☀ Hero — the helpers (`/hero`)
Founder: the hero is the guardian of society — people who help in any way,
any form; instead of politicians; anyone can be one; voting is only one
mechanism of helping, not the identity.
v1: the public layer of people who help — the roll (register + accept the
core + start helping), a directory filterable by place/Agency/topic, visible
acts and live mandates, and the become-a-hero path. Rank is display only
(§8.8). Writes: none (reads heroes, actions, mandates).

### 🌍 Agency — the local crew (`/agency`, `/agency/[slug]`)
Founder: like party branches — a friends-of-the-park group, except for helping
in any way, shape or form; a physical group of people that work together.
v1: find or found instantly — name + free-text territory (province/city/
suburb; no authoritative ward dataset), founder auto-joins, members list,
the Agency's own matters and opportunities, its ledger slice. Founding =
accepting the constitution-core charter version. Fork/exit rights stay
published (clause 18). Writes: `meyvanguard_agencies`, membership.

### ☁ Council — where voting happens + the archive (`/council`,
`/council/[slug]`, `/council/archive`)
Founder: that's where all the votes get done; the AI helps you vote and
explains why, learns to vote like you would; anyone can have a voice on the
subject, but the person actually helping carries more power than someone in
the background.
v1: the core logged-in surface. Open matters list (filter by scope/basis/
topic); propose instantly (any registered hero); deliberate thread
(`meyvanguard_issue_posts`); direct vote; delegate per-issue/per-topic/global
(human, or your own AI proxy); live weighted tally with quorum meter; close →
hash-chained decision in the **archive** (the platform-wide open ledger —
founder's explicit choice); passed → mandate owner + execution tracking.
`/council/archive`: searchable decisions with tally audit, mandate status,
export (JSON/CSV).

### 🕳 Sword — your own account/record (`/sword`, login-gated)
Founder: their voting power, what they're helping with — the user's profile
and all the information about them; the sword is his own stuff.
v1 tabs: **Voice** — the weight explorer (per-matter factor breakdown),
my delegations given/received, my AI proxy config; **Record** — my votes,
acts, opportunities answered, mandates owned, and my ledger slice; **Account**
— public profile fields, place, age band, POPIA export/delete, notifications.
The global ledger does not live here (Council archive does); the Sword shows
the personal slice.

### 💧 Alliance — agencies together (`/alliance`, `/alliance/[slug]`)
Founder: the group form of local agencies — how they communicate with one
another and coordinate action with one another.
v1: member Agencies, a comms thread (`meyvanguard_alliance_posts`), shared/
coordinated matters and campaigns across Agencies, cross-Agency and national-
scope matters. Private-Agency affiliation (clause 16) is secondary — an open
door, published, without a dedicated onboarding flow in v1.

### 💨 Call — opportunities to help (`/call`, `/call/[slug]`)
Founder: available opportunities to help others; anyone can act; in a vote,
helping should carry significance if relevant.
v1: the board of concrete needs — help requests, tasks, concerns — anyone can
post and anyone can answer, **no vote required to help**. One-click escalation
("this needs a collective decision") spawns a linked Council matter; a passed
matter spawns execution opportunities; answering a linked opportunity raises
the responder's stake factor on the connected matter (§8.1). Writes:
`meyvanguard_opportunities`, `_responders`, updates.

### 🔥 Academy — the guidance library (`/academy`)
Founder: in-app guiding stuff for how everything works; access to the
information relevant to whatever you're voting on.
v1: the guide library (§10.3) **plus** context cards embedded where needed
(vote screen, propose form, delegate controls, Call response, Agency
founding, weight explorer) and a dossier rail on matters. No gating, no
quizzes, no certificates. Built on `@meymatrix/academy` + the ui area (§5.4).

### Founding documents & the Avatar
`/constitution` keeps the full founding text and gains a status banner
("core kept · rest under renegotiation") + the constitution-core one-pager
(§10.2). `/roadmap` refreshes to platform-first sequencing. The Avatar of
Awakening appears as founder symbol/emblem in the public record only —
**zero in-app powers** (no veto button, no solo amendment, no fund control).
App-admin is a separate, logged role (§8.7).

### Front door (`/`)
Replaces the old essay landing: the loop in miniature (seven-seat map),
live counts (heroes, Agencies, open matters, open opportunities), latest
archive entries, a join CTA (→ register when logged out; → `/council` when
logged in), founding-document links. Tight, real, no brochure prose.

---

## 8. Mechanics — decided

### 8.1 Weighted voting (clause 30, day 1) — `WEIGHT_POLICY_V1`

```
BASE     adult (18+) = 50
         youth (14–17) = age          (clause 30.2)
         adult-reserved matter → youth weight = 1   (clause 30.3)
FACTORS  (multiplicative, per matter, evidence-based — §8.4):
  stake        linked requester/responder   ×1.5
               scope-Agency member/resident  ×1.2
               otherwise                    ×1.0
  competence   verified acts in the matter's topic tags:
               0 → ×1.00 · 1–2 → ×1.05 · 3–5 → ×1.10 · 6+ → ×1.20
CLAMP    [1, 100]
DELEGATION transfers the delegator's own computed weight into the
          delegate's bloc (cast_via = delegate). Received delegations do
          NOT multiply the delegate's own weight — trust IS the transfer.
NATIONAL-SCOPE matters: compress toward equality
          w' = 50 + (w − 50) × 0.35, then clamp.
PARTY-REALM matters (internal): one hero, one vote — equal (clause 30.1).
```

Every vote stores its full factor breakdown; the Sword weight explorer
renders it; each tally snapshot freezes it. Constants live in
`@meymatrix/gov/policy.ts` as `WEIGHT_POLICY_V1` — changes are a version
bump, never a silent edit. `⚠️ FOUNDER` ratifies the constants at the end of
phase 1 (one-screen preview) before any user sees them.

### 8.2 Matter types, quorum, thresholds — `THRESHOLD_TABLE_V1`

| Type | Carries | Quorum (distinct participants) | Pass |
|---|---|---|---|
| `advisory` (default) | a recommendation / community voice | max(3, 10% of scope roll) | majority of cast weight |
| `binding-movement` (Party Realm) | binding on the movement | 20% of scope roll | majority of cast weight |
| `constitutional` | amends the renegotiated core (movement-internal only in v1) | 30% of scope roll | 2/3 of cast weight |
| `treasury` | directs recorded funds (manual confirmation, §8.6) | as binding | majority + mandatory disclosure field |

Proposer picks the type at proposal; misclassification is reportable and
app-admin may reclassify (logged). Unused/cyclic/unreachable weight is
recorded unused and excluded from the denominator (clause 32.3). Conflicted
voters declare interest; conflicted weight abstains (clause 32.4, v1: a
declare-interest checkbox at vote time).

### 8.3 AI proxy (your delegate)
Rule-based in v1 — **no LLM calls**: the proxy casts only when the owner has
a recorded position matching the matter's topics (or a standing-values rule
the owner wrote); otherwise it **abstains** — it never guesses silently.
Every AI-cast vote carries a mandatory plain-language rationale
("you set X on topic Y; this matter is Y because …") and is flagged
`cast_via = proxy` in tallies and the archive. Learning = suggestions derived
from the owner's manual direct votes, queued and applied **only on owner
approval**. Owner-liability notice on the config screen. LLM-assisted proxies
are phase 2+ (MeySingularity assistant track) — the interface leaves room
(the rationale + position-source fields), the constitution's guardrails
(clause 31.5: transparent, inspectable, revocable, disclosed, never holds
office) are enforced from day 1. Public seeded proxy personas remain
delegatable public delegates, distinct from your own proxy.

### 8.4 Stake evidence (v1, honest)
Platform-verified inputs only: responder/requester status on the linked
opportunity; Agency membership in the matter's scope. Residence folds into
Agency membership (self-declared place on the Agency, contestable by report).
No third-party address verification. Contested stake assignments: report →
app-admin reviews → adjustment logged. Self-declared proximity beyond these
inputs is explicitly deferred (phase 2+).

### 8.5 Mandates & execution
On pass, the matter gains a mandate owner (defaults to the proposer,
transferable). Status: `mandated → in_progress → done | failed_openly`, with
updates on the matter. Staleness: 14 days without an update → nudge
notification; 30 days → visible flag on the archive entry. Reassignment: a
no-confidence matter (ordinary type, same scope) reassigns or marks
`failed_openly`. Completion writes linked acts and closes the mandate.
Full clause-43 recall machinery is phase 2; v1 mandate accountability is
this reassignment path, in the open.

### 8.6 Treasury (scoped honestly)
Treasury matters are a flagged Council matter type. v1 records treasury
**decisions** and **movements** with manual confirmation by the
treasury-guardian role (appointed via an ordinary Party Realm matter;
distinct from the founder's symbolic Avatar seat — the Avatar has no
in-app fund authority, honouring clauses 46.3/51 separation). The legal
holder is the party's real bank account outside the platform. Payments
integration is phase 2. Party funds vs community treasury are tagged
separately in the ledger.

### 8.7 Moderation & app-admin (distinct from the Avatar)
An `app_admin` flag on heroes, seeded to the founder's account, appointable
and removable by ordinary Party Realm matter. Powers, all logged in the
archive: report-queue triage; matter type reclassification; stake adjustment
on contest; suspension of propose rights on abuse (appealable via advisory
matter). Nothing else. The Avatar office has zero in-app powers (decision
log §2.2) — admin is an office, not a throne.

### 8.8 Rank (v1: display only)
Derived from verified acts: `C <5 · B 5–14 · A 15–39 · S 40+`. Shown on
profiles/directory as earned identity vocabulary. **No effect on weight** —
the competence factor uses verified domain act counts directly, not the rank
label. Clause 13 renegotiation (whether rank means anything more) is
recorded as open; nothing in v1 depends on the answer.

### 8.9 Age & POPIA
Signup requires 14+ (clause 19.1); capture **birth year only**, displayed as a
band (14–17 / 18+), used only for weight math and adult-matter gating, with
an explicit consent line at signup. Sword → Account offers export (JSON) and
delete-me. The party's POPIA duties (clause 27) are implemented as: direct
collection, purpose-bound use, no selling, breach-note capability via
notifications, Information Officer named on the constitution page.

### 8.10 Archive & audit
The Council archive is the platform-wide open ledger (founder's choice).
Per-vote rows with weight + factor breakdown + `cast_via`; handles public by
default with a pseudonymous display option in Sword → Account. Decisions are
hash-chained per scope (`@meymatrix/gov/hash.ts`) for tamper evidence.
Export: JSON + CSV per matter and per scope. The archive is readable logged
out.

### 8.11 Scope boundary (clause 29 reconciled with "anything connected to you")
Every matter carries an explicit `authority_basis`:
- `movement-binding` — binding on MeyVanguard structures (Party Realm);
- `community-voice` — a recorded mandate to act on stewarded/absorbed
  things (advisory to the world outside);
- `open-position` — a public statement, non-binding.
The platform never simulates or replaces a state election (absolute); the
propose form says so. The basis travels with the matter into the archive and
is filterable. This is how "anyone can have a voice on the subject" and
clause 29's honesty both survive.

### 8.12 Notifications (reuse `meyvanguard_notifications`)
Matter opened in your scope; vote closing soon; delegation received/changed;
your proxy abstained (with reason); mandate assigned/stale; opportunity near
you (same Agency); learning suggestion ready. Push via the pwa kit, honouring
its server/client split.

### 8.13 Gateway wording (Q13)
No MeyGateway changes in this build. After v1 ships, the founder approves an
updated MeyVanguard entry (founding round wording → platform-first
sequencing) as a separate micro-task. Until then the gateway entry stands.

---

## 9. Data model — additive migrations only

One shared Supabase project; `meyvanguard_*`-prefixed tables; migrations in
`citadel/supabase/migrations/`; never edit an applied migration; RLS on
every table; route handlers are the only writers for close/tally operations.
Existing tables are reused under new semantics. Legacy academy tables
(`modules`, `module_progress`, `module_steps`, quiz, certificates) and
`squads`/`squad_signups` stay read-compatible but leave the UI (the Academy
seat is rebuilt on the kit system; squads are superseded by opportunities).

**New tables**

| Table | Key columns |
|---|---|
| `meyvanguard_opportunities` | id, kind (help_request/task/concern), title, detail, place fields, agency_id (nullable scope), requester_hero_id, status (open/claimed/in_progress/done/closed), urgency, needed_by, source_issue_id (nullable), created_at |
| `meyvanguard_opportunity_responders` | opportunity_id, hero_id, role (responder/owner), joined_at, unique(hero, opportunity) |
| `meyvanguard_opportunity_updates` | opportunity_id, hero_id, body, created_at |
| `meyvanguard_alliance_posts` | alliance_id, hero_id, body, created_at |
| `meyvanguard_academy_progress` | hero_id, guide_id (namespaced text), read_at, completed_at, unique(hero, guide) |

**Column deltas on existing tables**

| Table | Add |
|---|---|
| `meyvanguard_heroes` | birth_year (int, nullable), province, city, suburb, public_bio, show_handle_only (pseudonymity toggle), app_admin (bool default false) |
| `meyvanguard_agencies` | charter_version (text), province, city, suburb (free-text territory), status already exists |
| `meyvanguard_issues` | realm (party/community), scope_type (agency/alliance/national), scope_id, topic_tags (text[]), authority_basis, matter_type (advisory/binding/constitutional/treasury), quorum_config jsonb, weight_policy (text, e.g. `WEIGHT_POLICY_V1`), closes_at, source_opportunity_id, owner_hero_id (mandate), execution_status (mandated/in_progress/done/failed_openly), execution_note, mandate_opened_at, adult_reserved (bool), disclosure (text, treasury), declared_interests handled at vote level |
| `meyvanguard_votes` | weight (numeric), factors jsonb, cast_via (direct/delegate/proxy), delegate_hero_id, proxy_id, rationale (text, proxy votes), voted_at |
| `meyvanguard_delegations` | scope_type (issue/topic/global/agency), scope_key, expires_at |
| `meyvanguard_ai_proxies` | owner_hero_id (nullable → personal proxies), enabled, values_text, topic_positions jsonb, suggestions jsonb |
| `meyvanguard_decisions` | authority_basis, matter_type, snapshot jsonb (canonical ArchivalSnapshot), snapshot_hash, prev_hash, scope_chain_key, mandate snapshot fields, export shard ready |
| `meyvanguard_actions` | opportunity_id, issue_id (links), verification status already exists |

**RLS** (patterns from `20261211150100_meyvanguard_hero_rls.sql` /
`20261211151700_meyvanguard_squads_captain_policy.sql`): public read on
published rows; every write scoped to `auth.uid()` → hero profile; tally/
finalize runs in a route handler after re-checking `closes_at`, under an
advisory lock; admin actions require `app_admin` and write audit rows.
Realtime: extend `20261211151600_meyvanguard_realtime_identity.sql` patterns
to opportunities, matter threads, live tallies.

**Route handlers** (app-owned, session-identifying, as today):
`/api/matters` (propose/edit/close-early), `/api/matters/[id]/vote`,
`/api/matters/[id]/finalize`, `/api/delegations` (give/revoke),
`/api/proxy` (config/positions/approve-suggestion),
`/api/opportunities` (post/respond/update/complete/spawn-matter),
`/api/agencies` (found/join/leave), `/api/alliances` (found/link/post),
`/api/academy` (progress), `/api/account` (profile/export/delete),
`/api/report` (report queue), `/api/admin` (logged admin actions).

---

## 10. Content deliverables

### 10.1 The lexicon (`src/lib/lexicon.ts`)
Mey word → plain job → seat/system → constitution clause. The
standardisation artifact the founder called for, mirrored to the kit element
vocabulary, never inventing parallel terms. Seed entries: hero (member who
helps), agency (local crew/branch), alliance (agencies coordinating), matter
(a decision put to a scope), opportunity (a chance to help), call (the board
of opportunities), council (where votes happen), delegation (lending your
voice), proxy (your rule-based delegate), weight (1–100 relevance),
quorum, mandate (execution owner), archive (the open record), sword (your
own record), academy (the guidance library), vanguard (a hero proven by
absorbed authority — kept as identity vocabulary, no v1 mechanic), legion
(the roll of heroes), act (a verified helping), rank (earned display:
C/B/A/S). Rendered on `/academy` and reused by future apps.

### 10.2 Constitution-core one-pager + status banner
`/constitution` keeps the full founding text (Preamble + Parts I–IX) and
adds: a status banner ("core kept · rest under renegotiation") and a
one-pager naming the core the app runs on: clause 4 vision (wording may
tighten), 5 values, 8 stewardship + redundancy, 12 Agency no-permission,
18 autonomy/fork/exit, 20 joining by acceptance, 22 rights, 28/34 open-source
forkable platform, 49 open money beyond legal minimum, 50 ad-free
(entrenched), 51 community-treasury separation, 56–57 dissolution-on-success
spirit. Symbolic-for-now clauses (9–11, 37.4, 41.3, 45.3, 54–55) stay
published as text with no in-app powers. Any edit to constitution *text* is
`⚠️ FOUNDER`-approved (§13).

### 10.3 Academy registry — first guides (~9, short, plain-voiced)
1. What a hero is (and anyone can be one) — surfaces: hero, landing
2. Raise a concern vs answer a Call — surfaces: call
3. Propose a matter — instantly — surfaces: council/propose
4. Your weight, explained (the 1–100 factors) — surfaces: sword, council/vote
5. Delegate to a hero, or to your proxy — surfaces: council, sword
6. Read a tally and the archive — surfaces: council, archive
7. Own a mandate: execution in the open — surfaces: council/mandate
8. Money: treasury decisions, recorded — surfaces: council/treasury
9. Your data: age band, export, delete — surfaces: sword/account
Each guide carries `clauseRefs` where real. Embedded context cards come from
the same registry via `@meymatrix/academy` matching.

### 10.4 Seeds (honest, minimal)
Keep the two demo seats working (`nomsa@` S · Bellville, `sipho@` C ·
Observatory, delegated to Nomsa — README stays accurate). Seed a small honest
founding set with real SA place names: 2–3 Agencies, a handful of linked
opportunity+matter pairs in different states (one passed with a live
mandate, one voting, one advisory), 3–4 archive entries with hash-chained
snapshots, the guide registry, and the lexicon. Seeds are marked as founding
seeds in copy where a human would otherwise assume organic content.

### 10.5 Front door + roadmap refresh
`/` per §7. `/roadmap` rewritten to platform-first sequencing: the platform
(P1) → party registration & structures (P2) → Western Cape integration (P3) →
SA-wide (P4) — matching the founder's chosen order and the vision's
geographic ladder.

---

## 11. Phases — build in order, done-when listed

**P0 — Decisions on disk.** Lexicon, constitution-core one-pager text
(`⚠️ FOUNDER` before publish), academy guide registry, weight/threshold
policy constants drafted, MCP lookups for every new component name.
Done when: files exist, typecheck green, founder has the one-pager to react
to.

**P1 — Kit engines.** `@meymatrix/gov`, `ledger`, `works`, `academy`
packages + unit tests; ui areas `gov/ ledger/ works/ academy/` with
components registered via the meymatrix MCP generators, voiced,
`mey_pack_check` green both modes, screenshots during design (both modes,
desktop + 390px), explorer entries in the `dev` showcase.
Done when: `pnpm --filter` each engine's tests green; `gen:check` green;
weight-policy preview screen ready for `⚠️ FOUNDER` ratification.

**P2 — Schema.** Additive migrations (§9), RLS, realtime additions, seed
refresh via `scripts/seed-auth.mjs` + SQL seeds.
Done when: migrations apply clean; RLS verified per table (session-scoped
writes, public reads); demo seats still work; `check-routes` green.

**P3 — Register & the Sword shell.** Register = auth + core acceptance +
birth-year/POPIA line + heroes row; `/login` keeps one-tap demo buttons;
`/sword` three tabs (Voice/Record/Account) with weight explorer rendering
`WEIGHT_POLICY_V1`.
Done when: a fresh hero can register, see their weight breakdown, export/
delete their data; screenshots recorded.

**P4 — Council vertical slice.** Propose → deliberate → vote → delegate →
proxy → live tally → finalize → hash-chained archive → mandate fields; the
"needs you" strip on the logged-in home.
Done when: the full loop runs for both demo seats and a fresh hero; tally
unit tests cover chains/cycles/revocation; archive renders logged-out;
screenshots recorded both modes.

**P5 — Call system.** Opportunities CRUD/respond/update/complete;
spawn-matter and spawn-execution links; stake factor wired from responder
status; notifications.
Done when: a concern raised → answered → escalated → voted → executed
end-to-end works with real rows; screenshots recorded.

**P6 — Agency + Alliance.** Open-SA founding/discovery, membership, local
matters/opportunities; Alliance threads + cross-Agency scope matters.
Done when: founding an Agency in a free-text SA place works; a matter in an
Alliance scope tallies across member Agencies; screenshots recorded.

**P7 — Hero layer.** Directory with filters, become-a-hero path, acts and
mandates display, rank derivation display-only.
Done when: directory reads live data; profile shows derived rank from seeded
acts; screenshots recorded.

**P8 — Academy seat + context cards.** Registry rendering, embedded context
cards (vote/propose/delegate/call/agency/weight surfaces), matter dossier
rail, progress writes.
Done when: every §10.3 surface shows the right guide; progress persists;
`/academy` renders the library; screenshots recorded.

**P9 — Front door + documents.** New `/`, constitution status banner +
one-pager (`⚠️ FOUNDER` text sign-off), roadmap refresh, lexicon surface.
Done when: pages live, old brochure landing removed, links intact,
`check-routes` green; screenshots recorded.

**P10 — Hardening.** Report queue + app-admin actions (all logged);
rate limits on propose/respond; POPIA export/delete verified; a11y pass
(eye labels, focus, contrast in both modes); offline behaviour re-checked
(offline page, guarded prefixes, worker `VERSION` bump); moderation copy.
Done when: abuse paths handled and logged; verify loop full pass green.

**P11 — Full verification.** Scoped typechecks, engine tests, `check-routes`,
`gen:check`, PWA pack check; walkthroughs as both demo seats and a fresh
hero on desktop and 390px, both modes, screenshotted; README rewritten to
describe the new app honestly (this PLAN.md stays as the build record).
Done when: everything above is green and the tree is clean at the boundary
commits.

**P12 — Deploy (gated).** `⚠️ FOUNDER` say-so required. `@mey-deploy-release`:
clean tree, `scripts/projects.tsv` row, `pnpm deploy:mey vanguard` →
meyvanguard.meyempire.com. Never before the gate.

---

## 12. Non-goals (explicitly not in v1)

Payments or money movement in-platform; anything that simulates or replaces
a state election; rank affecting power; Avatar in-app powers; full clause-43
recall machinery (v1 = mandate reassignment only); cross-app academy
progress sync; LLM-driven proxy votes; authoritative ward/geography
datasets; a Private-Agency onboarding flow (published door only); native
mobile apps; the MeyAvatar extraction itself (§6 — roadmap, not this build).

## 13. Founder gates (`⚠️ FOUNDER` — build up to, never past)

1. P0/P9: constitution-core one-pager text + any constitution *text* edit.
2. P1: `WEIGHT_POLICY_V1` + `THRESHOLD_TABLE_V1` constants preview.
3. P10: seed content wording (honest, real-SA names, marked as founding).
4. P12: deploy.
Everything else is build-agent discretion inside this plan.

## 14. Risks → mitigations

- **Weight gaming** → evidence-based factors only, published policy, per-vote
  snapshots, contest path, admin adjustments logged.
- **Open proposing → spam** → rate limits, report queue, admin reclassification,
  visibility defaults.
- **AI proxy confusion** → abstains without positions, mandatory rationale,
  flagged in archive, owner-approved learning only.
- **POPIA** → birth-year-only capture, band display, export/delete,
  pseudonymity option.
- **Scope creep via kit work** → engines stay pure and small; the MeyAvatar
  extraction is a recorded follow-up, not this build.
- **Honest expectations** → authority_basis labels; the platform never claims
  state power; seeds marked as seeds.
