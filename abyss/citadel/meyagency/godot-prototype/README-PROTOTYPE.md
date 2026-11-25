# MeyAgency Godot Prototype

**Question:** can a real Godot game live inside the Mey kit shell so the app
and the game feel like one world?

**Answer so far:** yes. Ember Forge (GDScript, Godot 4.6, single-threaded web
export) boots into a React-owned canvas via the `Engine()` API — same JS
context, no iframe. The fire ambient (`MeyShell element="fire"`) shows through
until the engine reports `ready`, then the canvas fades in. Typed JSON-string
messages cross both ways; runs persist to Supabase under the shared Mey login.

## Run it

```bash
cd /mey/citadel/meyagency/godot-prototype
pnpm dev   # http://localhost:3113
```

The game build is already baked into `public/game/build/`. To re-bake:

```bash
./scripts/export-web.sh   # GODOT_BIN override supported
```

## Layout

- `game/` — Godot 4.6 project (Ember Forge). `gl_compatibility` renderer,
  GDScript only, zero imported assets. All drawing derives from the live
  viewport size each frame, so any aspect fits (forge stays centred,
  spawn band spans the width, fall speed scales with height).
- `/` — the showcase: fire shell, GameStage panel (auto-boots, fades in on
  `ready`), CommandDeck, BridgeLog tape, LiveScores.
- `/play` — the game at full window size. The canvas owns the viewport
  (backing fitted to the element × dpr via ResizeObserver, engine policy
  None so Godot never forces window-sized canvas); kit floats over it as
  pointer-transparent overlay (score HUD, back link, collapsible deck).
- `scripts/export-web.sh` — headless export to `public/game/build/`.
- `src/lib/game-bridge.ts` — the typed bridge contract (mirror of
  `game/src/bridge.gd`). `src/lib/game-engine.ts` — loader + prefetch + boot.
- `src/components/` — prototype-specific (never `Mey*`): PrototypeShell,
  GameStage, CommandDeck, BridgeLog, LiveScores, AuthBar, AuthForm.
- `supabase/migrations/` — `meyagency_godotprototype_scores` (owner-RLS,
  realtime enabled; applied to the shared MeyGateway project).

## Bridge contract

Events (game → app): `ready {}` · `score {score,combo,total}` ·
`wave_cleared {wave}` · `game_over {score,wave,total}` · `error {message}`

Commands (app → game): `hello {playerName}` · `set_difficulty {level 1..5}` ·
`send_wave {}` · `set_tint {hex}` · `pause {paused}` · `reset {}`

Payloads cross as JSON strings: app calls
`window.__meyGameReceive(kind, payloadJson)`; the game calls
`window.__meyGame.emit(kind, payloadJson)`.

## Current export

`public/game/build/`: `index.html` · `index.js` (315,759 B loader) ·
`index.wasm` (37,686,550 B engine, single-threaded) ·
`index.pck` (14,168 B game) + icon/splash/worklets.
`GODOT_THREADS_ENABLED = false` — no COOP/COEP headers needed.
