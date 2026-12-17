# MeyHalo — the Sable Coast signal watch

A fictional coastal signal-watch club: volunteers who staff seven little
lighthouses and lookouts along the Sable Coast, keep the signal lamps lit,
run drills, and coordinate relief campaigns when storms hit. Front-end only —
every person, place, and mark is invented.

Built on `@meymatrix/ui` with its own kit additions:

- **`halo` element** — signal-lantern emblem (hanging ring, cap, cage posts,
  base, finial) and glyph in the shared eye frame; seatless in the gateway
  mandala like `style`/`delta`.
- **`lantern` theme pack** — deep midnight blues with one warm amber signal
  light (canonical dark), pale dawn light mode. Oswald display, Inter body,
  JetBrains Mono station labels.

Seven pages, one per direction, under the axial eye-row nav (`MeyAxialNav`)
with the open page enthroned in the middle:

| Direction | Page | Route |
|---|---|---|
| Sun | Watch | `/` |
| Fire | Drills | `/drills` |
| Air | Signals | `/signals` |
| Water | Crew | `/crew` |
| Earth | Stations | `/stations` |
| Sky | Council | `/council` |
| Abyss | Campaigns | `/campaigns` |

Interactions: drill tabs + completions ledger, signal-window sign-up with
confirmation slip, council rehearsal votes, crew search, and a dawn/nightfall
mode switcher (sun/moon icons) in the footer.

Dev: `pnpm dev:halo` (port 3115).
