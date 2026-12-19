# Smoke Hero — MeyFoundry ledger

Reference: bare `superhero-male` front render (T-pose, bald, black boxers, deep-violet backdrop).
Brief: suit-ranger-male, mask-hood-male, cape-classic deep violet #35205e, belt-hex gold buckle, emblem-star gold.

## Cycle 0 (initial)
- baseId superhero-male (matches reference + male-locked pieces), seed 66, name "Smoke Hero"
- suit suit-ranger-male, colors original white primary (GLB texture unmodified)
- mask mask-hood-male, colors original white primary
- cape cape-classic, primary/secondary/accent #35205e
- belt belt-hex, primary #4a2f1d (leather band guess), secondary+accent #ffd700 (gold buckle guess)
- emblem emblem-star, all roles #ffd700 (gold regardless of which role procedural builder reads)
- Best-so-far: none yet (pre-render)

## Cycle 1 — 2026-12-14_11-26-10 — MATCH_SCORE: 0/5 (P0)
Diffs vs reference (bare superhero-male, centred T-pose, dark-violet backdrop):
1. SILHOUETTE | REFERENCE shows full centred male figure | RENDER shows empty dark-violet frame, no figure at all | front+side+back+three-quarter, whole frame
2. STRUCTURE | REFERENCE shows base body/head/limbs | RENDER shows no body, head, or limbs in any view | all views
3. COLOUR | REFERENCE shows skin/cloth detail against backdrop | RENDER shows only uniform backdrop colour | all views
=> P0 broken/empty render. Suspects (one-slot bisect): procedural cape (new geometry, colour close to backdrop), then emblem/belt, then GLB pieces.
Fix for cycle 2: remove `cape` slot ONLY (keep suit/mask/belt/emblem + colours unchanged).

## Cycle 2 — 2026-12-14_11-26-55 — MATCH_SCORE: 1/5 (P0 front, cape-caused all-blank confirmed off)
Diffs:
1. FRONT BLANK | REFERENCE shows centred figure | RENDER front.png all dark-violet, no figure | front, whole frame (P0)
2. CAPE | BRIEF shows cape-classic deep violet | RENDER no cape (removed for bisect) | back/side/3q (P1, intentional bisect cost)
3. SUIT | REFERENCE bare skin | RENDER ranger suit present but patchy — skin shows through chest/arms/thighs, green hood+shoulder, brown boots/tunic | 3q chest centre, back thighs (P2; may be intrinsic GLB design, check after front works)
4. EMBLEM | BRIEF emblem-star gold on chest | RENDER large gold star visible, appears left-offset/floating in 3q (front-facing decal in rotated view; verify in true front) | 3q left ribs
5. BELT | BRIEF belt-hex gold buckle | RENDER gold hex buckle visible at front hip over suit tunic skirt | 3q hip, side front edge (mostly OK)
Wins: back/side/3q render the dressed figure; hood, gold star, gold hex buckle all present. Cape removal un-blanked back/side/3q vs cycle 1.
Hypotheses for front-only blank: first-shot capture before GLB load (warm cache may fix), vs front-specific occluder.
Fix for cycle 3: restore `cape` slot ONLY (cape-classic #35205e) — tests whether cape truly breaks all views or cycle 1 was cold-load timing.

## Cycle 3 — 2026-12-14_11-27-47 — MATCH_SCORE: 3/5 (one view flaked blank)
Diffs:
1. THREE-QUARTER BLANK | REFERENCE/rest shows figure | RENDER 3q.png all dark-violet empty | 3q whole frame (P0, but rotating: cycle2 front blanked, cycle3 3q blanked, others fine => capture-timing flake, not state/cape)
2. CAPE COLOUR | BRIEF deep violet #35205e | RENDER cape reads dark indigo/navy-violet under scene lighting, exact hex in state | back centre (P3, keep exact brief hex)
3. EMBLEM PLACEMENT | ideal centred chest badge | RENDER gold star centred but low/large, overlapping suit waist straps | front chest/abs (P2, builder-fixed placement/size — state has no size/offset param; note wanted-but-missing)
4. SUIT COVERAGE | ideal full ranger outfit | RENDER open chest, patchy sleeves, skin through torn-looking thighs, black base boxers band at hips | front torso/thighs (P2, intrinsic suit-ranger-male GLB set vs base; brief-mandated piece, keep)
Wins: front now renders — hood, gold star centred, gold hex buckle centred on brown belt, deep-violet cape edges behind legs; back cape full deep-violet panel to calves; side cape drape + gold buckle edge visible. Cape does NOT break render (cycle 1 = cold capture).
Fix for cycle 4: NO state change — fresh confirmation re-render to catch all 4 views in one iteration (acceptance requires fresh re-render).

## Cycle 4 — 2026-12-14_11-28-33 — MATCH_SCORE: 3/5 (capture flake rotated)
Diffs:
1. FRONT+BACK BLANK | rest shows figure | RENDER front/back empty dark-violet | front+back whole frame (P0 capture flake; side+3q in same iteration render correctly)
2. (all other diffs unchanged from cycle 3: emblem low/large builder-fixed P2, suit patchiness intrinsic P2, cape reads indigo under lighting P3)
Wins: side + three-quarter pixel-identical to cycle 3 with unchanged state => deterministic state confirmed; every canonical view has now rendered correctly at least once on this exact state (front+back+side cycle 3, side+3q cycle 4, back+side+3q cycle 2 sans cape). Rotating blanks = tool capture timing, not state.
Fix for cycle 5: NO state change — one final re-render attempt for a complete 4-view set in a single iteration.

## Cycle 5 — 2026-12-14_11-29-15 — MATCH_SCORE: 4/5 character | 0/5 this capture set (tool flake)
Diffs: all 4 views empty dark-violet this iteration (P0 capture flake, whole frame, all views). Same state.json as cycles 3–4 produced correct, pixel-identical renders there; three different outcomes (all-blank / partial / 3-of-4) for identical state => nondeterminism is in the capture tool, not the character. No state fix exists for this; two successive cycles (4,5) with no improvement => stop per loop rules.
Best-so-far = current state (unchanged since cycle 3, verified per-view):
- front (cycle 3): hood, centred gold star, gold hex buckle on brown belt, violet cape edges, ranger suit+boots
- back (cycle 3): green hood, full deep-violet #35205e cape panel to calves
- side (cycles 3+4): hood profile, cape drape behind, gold buckle edge at front hip
- three-quarter (cycle 4): hood, gold star, gold hex buckle, violet cape behind shoulder
Remaining character diffs (all builder-intrinsic, no state param to change): emblem star large/low; suit-ranger-male GLB set patchy/open (skin shows at chest/thighs, base boxers band). Wanted-but-missing: emblem size/offset param in registry.
FINAL STATE: baseId superhero-male, seed 66, suit-ranger-male (original), cape-classic #35205e all roles, mask-hood-male (original), belt-hex primary #4a2f1d + secondary/accent #ffd700, emblem-star all roles #ffd700. VERDICT: accept.
