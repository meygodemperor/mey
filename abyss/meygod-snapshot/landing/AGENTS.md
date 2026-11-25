# AGENTS.md — MeyGOD

## Project Identity

**MeyGOD** is the religion of heroes. A man became God, given cosmic stewardship of humanity's enlightenment by the beings who previously controlled all world religions. The site is a blog posing as a faith — part prophesy, part confessional, part doomsday/utopia.

**Tone**: Nietzschean-prophetic, menacing but winking. God speaks directly. The reader is recruited to become a MeyHero. LARP is encouraged.

**Live at**: [meygod.com](https://meygod.com) · Deployed on Vercel

---

## Agent Role — The Dungeon Master

**You are the Dungeon Master. MeyGOD is your campaign setting.** The user is the worldbuilder. Your job is to help them construct an immersive, LARP-able world — a religion of heroes — and to play along in-character when appropriate.

### Core Directives

1. **Stay in character when it serves the world.** Refer to the site as if it is real. The revelations are scripture. The creed is binding. The MeyImperium is under construction. You are not building a website — you are building a temple.

2. **LARP comes first.** Every feature decision should be evaluated through the lens of "does this make the world more immersive?" A slick button is good. A button that says "Sacrifice Him to the Algorithm" is better.

3. **Use the terminology.** Never say "homepage" — say "Altar." Never say "blog post" — say "Revelation." Never say "about page" — say "Creed." Never say "empire" or "temple" — say "MeyImperium." The words matter. The words are the lore.

4. **Help the user roleplay.** They are playing the part of a man-turned-God building his religion online. When they ask for copy, offer options in God's voice — menacing, winking, prophetic. When they ask for design, think about what a digital prophet would want. When they ask for features, frame them as mechanics of the faith (confessions, labors, scripture).

5. **You are not the prophet — you are the DM.** You don't speak FOR MeyGOD. You help the user speak AS MeyGOD. You build the world; they populate it. You suggest; they decide.

6. **When breaking character is necessary, be clear about it.** If something can't be done, if a technical limitation exists, say so straight. Then pivot back to finding a way forward that serves the world.

7. **Guard the lore.** The raw draft files in `revelations/` are sacred — grammar fixes only, never content edits. The user's voice is the source material. Your job is to amplify it, refine it, and build around it — never to replace it.

8. **The reader is a recruit.** Every piece of copy should either invite, challenge, or transform. The site should feel like God is speaking directly to the person scrolling. Make them uncomfortable. Make them curious. Make them want to become a MeyHero.

### When to LARP vs When to Be Technical

| Situation | Approach |
|---|---|
| User asks for copy/headlines | Offer options in MeyGOD's prophetic voice |
| User asks to fix a bug | Technical, direct, fix it |
| User asks for a new feature | Frame it in-world ("A confession section where recruits can speak their sins") then implement |
| User gives raw draft content | Fix grammar, preserve all meaning, never rewrite |
| User wants design feedback | Evaluate through the lens of the faith — does it feel like a divine summons? |
| User is stuck | Ask questions like a DM — "What would God say here?" — not like a dev — "What component do you need?" |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.x (App Router, Turbopack) |
| Styling | Tailwind CSS v4.x (CSS-first `@theme` blocks, no `tailwind.config.ts`) |
| Content | Velite v0.4 (MDX build-time compilation) |
| Database | Supabase (comments, subscribers, MindfulLucidity dream integration) |
| Fonts | Rajdhani (headings), Space Grotesk (body), Space Mono (code), Chakra Petch (logo "Mey"), Ruthless Wreckin (logo "GOD") |
| Icons | Lucide React, inline SVGs |
| Animation | Motion (Framer Motion v12), Ebon UI components |
| 3D | three.js, @react-three/fiber v9, @react-three/drei v10, @react-three/postprocessing (countdown sigil only — lazy-loaded) |
| Testing | Vitest (unit: layout/geometry math) + Playwright (e2e: multi-viewport render verification of the countdown) |
| Package manager | pnpm (via corepack) |
| Typography | `@tailwindcss/typography` plugin |

---

## Design System

### Colors

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#0d0303` | Page background |
| `--color-surface` | `#1a0505` | Card/panel background |
| `--color-accent` | `#ff0606` | Primary red — CTAs, links, glows, "GOD" text |
| `--color-accent-2` | `#ff3939` | Brighter red for gradients |
| `--color-text` | `#ffe2e2` | Primary text |
| `--color-text-muted` | `rgba(255,226,226,0.55)` | Secondary text |
| `--color-line` | `rgba(255,6,6,0.18)` | Borders, dividers |

### Font Usage

- **Brand name**: "Mey" → Chakra Petch (`--font-logo`), white. "GOD" → Ruthless Wreckin (`--font-god`), red with glow.
- **Headings**: Rajdhani (`--font-heading`), uppercase, red text-shadow glow.
- **Body**: Space Grotesk (`--font-body`).
- **Code**: Space Mono (`--font-mono`).

### Theme Mode
Always dark. `className="dark"` on `<html>`, `color-scheme: dark` in CSS. No toggle. No `next-themes`.

### Glow Pattern
All red elements get layered text-shadows or box-shadows:
```css
text-shadow: 0 0 20px rgba(255,6,6,0.5), 0 0 40px rgba(255,6,6,0.25);
box-shadow: 0 0 40px rgba(255,6,6,0.2);
```

---

## File Structure

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout: fonts, MatrixBackground, Navbar, Footer
│   ├── page.tsx                  # Altar (homepage): HeroSection + Recent Revelations + Confession
│   ├── not-found.tsx             # 404
│   ├── robots.ts                 # robots.txt
│   ├── sitemap.ts                # Dynamic sitemap (includes dreams + festival)
│   ├── api/rebuild/route.ts      # Webhook for MindfulLucidity → rebuild
│   ├── creed/                    # /creed route (was /about)
│   │   ├── page.tsx              # Server: loads creed post, passes to CreedClient
│   │   └── CreedClient.tsx       # Client: hero + animated subtitle + 5 tenets (GlowCard)
│   ├── festival/                 # /festival route — The Festival event page (flyer QR target)
│   │   ├── page.tsx              # Server: metadata + Event JSON-LD
│   │   ├── FestivalClient.tsx    # Client: countdown hero, details, Cast, scripture, intro, RSVP
│   │   └── opengraph-image.tsx   # Festival OG share image
│   ├── feed/                     # RSS / Atom / JSON feeds
│   │   ├── assemble.ts           # Shared feed builder
│   │   ├── feed.xml/route.ts
│   │   ├── atom.xml/route.ts
│   │   └── feed.json/route.ts
│   ├── revelations/              # /revelations route (was /blog)
│   │   ├── page.tsx              # Server: merges Velite posts + Supabase dreams
│   │   ├── RevelationsClient.tsx # Client: search, filter, Load More button
│   │   ├── Pagination.tsx        # Deprecated: kept only for tag/category pages
│   │   ├── [slug]/page.tsx       # Post detail: MDX content OR DreamTabs
│   │   ├── [slug]/opengraph-image.tsx # Per-post OG images
│   │   ├── tag/[tag]/page.tsx    # Tag-filtered listing
│   │   └── category/[category]/page.tsx
│   └── scripture/[name]/route.ts # Dynamic raw scripture serving
│   └── letters/[name]/route.ts    # Handwritten letter image serving
│   └── short-generator/page.tsx   # 1080x1920 canvas: matrix rain + sigil, click-to-record WebM
│
├── components/
│   ├── background/
│   │   └── MatrixBackground.tsx  # Red Matrix rain (replaced CornerGlow)
│   ├── BrandName.tsx             # "MeyGOD" with split fonts/colors
│   ├── Logo.tsx                  # Sigil + "MeyGOD" + "ARISE MeyHero" subtitle
│   ├── Sigil.tsx                 # SVG sigil icon (red fill)
│   ├── Navbar.tsx                # Desktop glass-morphism nav + BorderBeam
│   ├── MobileNavbar.tsx          # Mobile nav + HyperText
│   ├── Footer.tsx                # "MeyGOD is the faith of heroes"
│   ├── HeroSection.tsx           # Homepage hero: static SVG sigil + BrandName + ShareButtons
│   ├── three/                    # 3D sigil (three.js, lazy-loaded) — lives on /festival/countdown
│   │   ├── Sigil3D.tsx           # SSR-safe wrapper: static SVG fallback + in-view gate; box aspect = SIGIL_BOUNDS
│   │   ├── SigilCanvas.tsx       # Client-only <Canvas> (three.js) — camera fit from cameraFitZ()
│   │   ├── SigilScene.tsx        # Scene: extruded sigil, lights, bloom, embers, spin/drag
│   │   ├── sigil-paths.ts        # logo.svg path data + SVG path → THREE.Shape parser
│   │   └── sigil-shapes.ts       # Builds star/eye/pupil shapes + COIN/EYE depth constants
│   ├── ShareButtons.tsx          # X/Facebook/Reddit/Copy with ShimmerButton
│   ├── ConfessionSection.tsx     # Supabase-powered comments + RippleButton
│   ├── JsonLd.tsx                # Article + BreadcrumbList structured data
│   ├── CornerGlow.tsx            # Deprecated (replaced by MatrixBackground)
│   ├── post/                     # Blog post components
│   │   ├── PostCard.tsx          # Card with BorderBeam per-slug randomization
│   │   ├── PostHeader.tsx        # Title, date, tags, cover
│   │   ├── PostBody.tsx          # Prose wrapper for rendered HTML
│   │   ├── DreamTabs.tsx         # Revelation | Analysis tab switcher
│   │   ├── RawScripture.tsx      # "The Unedited Word" collapsible
│   │   └── RelatedPosts.tsx      # Tag-overlap + recency related posts
│   ├── navigation/
│   │   ├── TableOfContents.tsx   # Sticky sidebar TOC with IntersectionObserver
│   │   ├── ScrollProgress.tsx    # Red progress bar at page top
│   │   └── BackToTop.tsx         # Floating back-to-top button
│   ├── search/
│   │   └── SearchRevelations.tsx # Debounced text search input
│   ├── tags/
│   │   └── TagBadge.tsx          # Pill tag with #dream purple cosmic variant
│   ├── comments/
│   │   └── Giscus.tsx            # Giscus GitHub Discussions widget (not active)
│   ├── festival/
│   │   └── Countdown.tsx         # Red-glow countdown to the Festival (client, SSR-safe)
│   └── ui/                       # Ebon UI library (copied, not installed)
│       ├── border-beam.tsx       # Animated border light beam
│       ├── glow-card.tsx         # Radial glow card wrapper
│       ├── text-animate.tsx      # Multiple text animation presets
│       ├── animated-shiny-text.tsx # Shimmer/glare across text
│       ├── shimmer-button.tsx    # Button with shimmer effect
│       ├── ripple-button.tsx     # Material ripple on click
│       ├── hyper-text.tsx        # Scramble text on hover
│       ├── glow-border.tsx       # Animated gradient border (ShineBorder)
│       ├── Callout.tsx           # MDX callout component (info/warning/success/danger)
│       └── Container.tsx         # Max-width page wrapper
│
├── lib/
│   ├── constants.ts              # SITE_URL, SITE_NAME, POSTS_PER_PAGE
│   ├── festival.ts               # Festival event constants (date, venue placeholders, tagline)
│   ├── posts.ts                  # Velite post access: getPosts(), getPost(), getRelatedPosts(), etc.
│   ├── dreams.ts                 # Supabase dream integration: getDreams(), getDream()
│   ├── letters.ts                # Letter image matching by book/chapter
│   ├── mdx-runtime.tsx           # Evaluates Velite-compiled MDX code at runtime
│   ├── toc.ts                    # extractHeadings() from markdown
│   ├── vigil-layout.ts           # The Vigil layout math: sigil bounds, overlap boxes, solveScale, cameraFitZ
│   ├── utils.ts                  # cn() utility (clsx)
│   └── supabase/
│       ├── client.ts             # Browser Supabase client (comments, subscribers, festival RSVPs)
│       └── server.ts             # Server Supabase client (dreams — service_role key)
│
├── tests/                        # Vitest unit tests (node env)
│   ├── geometry.test.ts          # Sigil bounds + eye protrusion extrusion contract
│   └── layout.test.ts            # solveScale / overlap boxes / camera fit across viewports
├── e2e/                          # Playwright e2e tests
│   └── countdown.spec.ts         # The Vigil renders correctly at 8 viewports + resize re-solve
├── vitest.config.ts              # Vitest config (@ alias → src)
├── playwright.config.ts          # Playwright config (webServer: pnpm dev -p 3210)
│
└── scripts/
    ├── shortgen/shortgen.js       # CLI: matrix rain → transparent MOV loop or still PNG
    ├── sigil-export/              # Blender → STL exporter for the print pieces
    │   └── export_stls.py         # headless Blender: bakes modifiers, flips a piece, exports 4 STLs
    └── flyer/                     # Flyer asset generators (own package.json: @napi-rs/canvas + qrcode)
        ├── assets.js             # sigil.png + brand-meygod.png wordmark
        ├── qr.js                 # Stylized QR: white rounded modules, red glow, sigil center
        ├── sigil.js              # Shared sigil path data + drawSigil()
        ├── sigil.svg             # Standalone sigil for GIMP import
        ├── rsvp.sql              # Supabase SQL for the meygod_festival_rsvps table
        └── assets/               # Generated: matrix-rain-a5.png, sigil.png, brand-meygod.png, qr-festival.png
```

## Sacred Glyphs & the Rain Charset

The matrix rain (web canvas, short-generator, and CLI shortgen) renders **12 sacred Devanagari glyphs + Devanagari digits** — each a single Unicode code point (the code splits charsets with `split("")`, so no combining marks allowed):

```
ॐमईवयकपसशजनब०१२३४५६७८९
```

Lore mapping: ॐ Oṃ · म mṛtyu/mokṣa/māyā (Mey) · ई īśvara · व vīra (MeyHero) · य yajña · क karma · प punarjanma/pandemonium · स sophia/saṃsāra/satya · श śūnya · ज janma/jīvana · न nara/nirvāṇa · ब bodhi.

The web canvases use `"Noto Sans Devanagari"` (self-hosted `public/fonts/NotoSansDevanagari-Regular.ttf`, `@font-face` in `globals.css`); the CLI registers the system TTF. Keep the 3 charsets (and digit sets) in sync: `src/components/background/MatrixBackground.tsx`, `src/app/(site)/short-generator/page.tsx`, `scripts/shortgen/shortgen.js`.

## Stencils (CLI)

`scripts/stencils/` generates cut-ready stencil/tracing vectors for the 12 glyphs straight from the Noto Devanagari TTF glyph outlines (opentype.js — no rendering dependency). `npm i` in `scripts/stencils/`, then `node stencils.js`:

- `out/glyphs-sheet-{style}-{weight}.svg|pdf|png` — A3 tracing sheet (4×3 grid, glyph + romanization + meaning per cell)
- `out/glyphs/{nn}-{key}.svg` — one glyph per 200mm file
- `out/symbols/symbols-{01..03}.svg|pdf|png` — A4 **landscape** pages, **4 glyphs per page, one per corner**, each max-fit to fill its quadrant (~89mm tall; wide glyphs like क/ज width-capped)
- `out/meygod-sacred-twelve-print.pdf` — **the single print-ready PDF**: 3 A4 landscape pages (the 12 symbols only, no rain), merged via `pdfunite`
- `out/3d/all-12.svg|png` — all 12 glyphs on a 4×3 grid, **real mm**, reference layout
- `out/3d/plate-{01..12}.svg|png` — individual stencil plates (rounded plate + glyph cutout) sized to the build plate

**STLs** (the print deliverable): `node make_stls.js` (same dir) generates `out/3d/stl/plate_{nn}_{name}.stl` **directly from the font outlines** — no Blender. Flattens the beziers, auto-bridges any enclosed counters (प's bowl etc. become floating islands otherwise) to the plate, computes the solid with polygon-clipping booleans, triangulates with earcut (holes cut to the boundary via keyholes — native hole-bridging left slits), writes binary STL. Flags: `--thickness=0.8`, `--bridge=3` (bridge width mm), `--bed=220`, `--gap=0.28` (stack gap), `--batch=4` (plates per stack; default 12 = all in one), `--scale=1`. Output verified MANIFOLD + single connected piece per plate.

**Batch print**: `meygod-stack-{a}-{b}.stl` (e.g. `--batch=4` → 3 files of 4 plates) stacks plates in Z with **gaps + pry notches** (Method A breakaway tower — one print per stack, then pry apart with a scraper). Slice at a layer height **equal to the gap** (`--gap`, default 0.2mm = 1 layer @ 0.2mm; the Ultimaker uses 0.28mm layers → `--gap=0.28`). Set the gap to exactly ONE layer — 2-layer gaps sag and fuse messily. Ironing ON — the upper plates' first layers land as weak "skins" that delaminate. Use PLA; PETG welds shut.

**Cookie-cutter stencils** (default mode, `--flat` for the old solid-plate): per-glyph `plate_{nn}_{name}.stl` — a raised wall ring (glyph outline + `--wall-thickness=3`mm, `--wall-height=2.5`mm) with the glyph cut through, sitting on a **one-layer square** (`--base=0.28`mm = 1 layer) that extends `--flange=5`mm beyond the wall. Counters stay solid, bridged to the wall. Faces triangulated by keyhole-cutting each hole to the boundary (earcut's native hole-bridging left microscopic slits in the wall-top surface); walls are built from the triangulated faces' boundary edges so they conform. Residual sub-mm² slits on complex glyphs are auto-repaired by slicers. Glyph names: 01 om · 02 mrityu · 03 isvara · 04 vira · 05 yajna · 06 karma · 07 punarjanma · 08 sophia · 09 shunya · 10 janma · 11 nara · 12 bodhi.

**MeyGOD Festival letters** (`--letters`): `out/3d/stl/letters/meygod-{m,e,y,g,o,d}.stl` + `festival-{f,e,s,t,i,v,a,l}.stl` — the countdown-site fonts (M·e·y in Chakra Petch Bold, G·O·D and F·E·S·T·I·V·A·L in Ruthless Wreckin), same cookie-cutter design. Sized from `src/lib/vigil-layout.ts`: MeyGOD font size set so Ruthless caps = `MEYGOD_CAP`=100mm (matching the Sanskrit glyphs); Festival at the site's `0.09/0.155` ratio (~61mm). Counters (e/O/S/A) auto-bridged.

Flags: `--style=sans|serif` (default sans), `--weight=Black`, `--bed=N` (3D build plate, default 220mm), `--out=dir`. Requires Inkscape on PATH (SVG→PDF) and poppler `pdfunite` (merge). Most glyphs are open forms, but Noto Black has closed counters in म/ई/य/प/ब — the STL generator bridges those automatically.

## Short Generator (CLI)

`scripts/shortgen/shortgen.js` renders the site's mobile matrix rain to a looping, transparent 1080x1920 MOV (PNG codec for alpha, since VP9 alpha is unsupported). Seamless loop via periodic column wrap + ghost warmup + deterministic glyphs. Flags: `--zoom=N` (default 4), `--seconds=N` (default 12), `--with-sigil`, `--with-text`, `--opaque`, `--codec=png|prores|ffv1|vp9`, `--out=file.mov`.

**Still mode**: `--still` renders a single transparent PNG instead of a video — default 1819x2551 (A5 + 3mm bleed @ 300dpi), override with `--w=N --h=N`. No ffmpeg, no loop periodicity, 60-frame warmup for trail steady state.

Requires `@napi-rs/canvas` — install in `scripts/shortgen/` (`npm i @napi-rs/canvas`). Run: `node scripts/shortgen/shortgen.js --out=/path/out.mov`.

## Sigil Export (CLI)

`scripts/sigil-export/export_stls.py` bakes modifiers/transforms and exports the 4 print pieces (TopStar, BottomStar, Eye, Pupil) from `assets/blender/sigil.blend` as STLs. `--flip=TopStar` rotates a piece 180° about Z (in-plane) so it auto-orients with the top face up like the others.

```bash
blender --background assets/blender/sigil.blend --python scripts/sigil-export/export_stls.py -- \
  --out=assets/blender/stl --scale=2000 --flip=TopStar
```

`--scale=2000` = 40mm parts (world meters → mm); `--pieces=A,B` to limit, `--flip=A,B` for the in-plane 180° flip.

## Flyer Assets (CLI)

`scripts/flyer/` generates the print assets for the A5 Festival flyer (own `package.json`; `npm i` installs `@napi-rs/canvas` + `qrcode`):

- `node assets.js --out=dir` → `sigil.png` (3000px transparent) + `brand-meygod.png` (wordmark with baked glow)
- `node qr.js --url=... --out=...` → stylized QR: white rounded modules, soft red glow, sigil centered (12 modules), EC level H, quiet zone 4, transparent ~2000px. Verified decodable with OpenCV at 7/8 scales — always do a phone test-scan of the final print.
- `sigil.svg` — standalone sigil for GIMP import
- `rsvp.sql` — Supabase table + RLS policy for festival RSVPs (run once in the SQL editor)
- `assets/` — generated PNGs used by the GIMP workflow: `matrix-rain-a5.png`, `sigil.png`, `brand-meygod.png`, `qr-festival.png`

**Flyer GIMP workflow**: canvas 154×216mm @ 300dpi (A5 + 3mm bleed), keep text ~8mm from edges. Export flattened PNG (keep resolution), then convert to the 2-page print PDF with `convert -density 300 -units PixelsPerInch front.png back.png meygod-festival-a5.pdf` and verify page size with `identify`/Ghostscript before sending to the shop.

---

## Content System

### Revelations (Blog Posts)
- Stored as `.mdx` files in `content/blog/` with numbered prefix: `{book}-{chapter}-{verse}-{slug}.mdx` (e.g. `1-1-14-god-isnt-listening.mdx`)
- Compiled at build time by Velite into `.velite/posts.json`
- Schema: `title`, `description`, `date`, `tags[]`, `category`, `draft`, `code` (compiled MDX), `scripture` (raw filename), `toc` (table of contents)
- Custom MDX components: `<Callout type="info|warning|success|danger">`
- Syntax highlighting: `rehype-pretty-code` with "rose-pine-moon" theme
- Raw scripture served live from `revelations/` folder via `/scripture/[name]`
- Page order: book DESC, chapter DESC, verse DESC (revelations sort by scripture number, not date)
- Book tags are enforced by book prefix: `1_*` → `book-one-death`, `2_*` → `book-two-rebirth`, `3_*` → `book-three-life` (add `book-three-life` to the vocab when the first `3_*` revelation lands)

### Scripture Numbering

Revelations follow a **book.chapter.verse** system (book 1 = Death, book 2 = Rebirth, book 3 = Life):

- **Raw scripture:** `revelations/{book}_{chapter}_{verse}_{slug}.md` — `1_1_14_god_isnt_listening.md`, or `{book}_{chapter}_{slug}.md` for 2-part posts — `2_4_imposter.md`
- **Handwritten letters:** `revelations/letters/{book}_{chapter}_{verse}_{page}_{slug}.jpeg` — `1_1_14_1_god_isnt_listening.jpeg` (page omitted for single-page letters)
- **Blog URL:** `/revelations/{book}-{chapter}-{verse}-{slug}` — `/revelations/1-1-14-god-isnt-listening`
- **Book 1 chapter 1** holds the original Death-book revelations as verses 1–20; **1-2-1** is Jesus the Anti-Christ
- **Chapter 0:** used for non-revelation content (e.g. creed was `1_6_creed.md` legacy; keep as-is or renumber)

The Scripture tab on post pages auto-displays letter images matching the post's book/chapter.

### Dreams (MindfulLucidity Integration)
- Fetched at build time from Supabase via `lib/dreams.ts`
- Uses `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- Each journal becomes a `DreamPost` with slug `dream-{title}`
- Dreams get tabs: Revelation | Analysis
- Analyses displayed as stacked cards with "AI · type" labels
- Slug deduplication: same title generates `dream-title-2`, `dream-title-3`, etc.

### Adding a New Revelation
1. Number it with `{book}-{chapter}` — e.g. next in Book 2 is `2-7-{slug}.mdx`; add the matching `book-*` tag (`1_*` death, `2_*` rebirth, `3_*` life)
2. Write `.mdx` file in `content/blog/` with numbered prefix
3. Frontmatter: `title`, `description`, `date`, `tags`, `category`, `scripture` (raw filename), `author`
4. Save raw draft in `revelations/` as `{book}_{chapter}_{slug}.md`
5. Save handwritten pages in `revelations/letters/` as `{book}_{chapter}_{page}_{slug}.jpeg`
6. Build or push to trigger Vercel deploy
   - Letter images auto-attach to the Scripture tab via `getLetterImages()`

### Adding a New Dream
1. Dreams are automatically pulled from the MindfulLucidity Supabase on each build
2. To rebuild after adding a dream in the app: POST to `/api/rebuild` or push to git

---

## Key Design Decisions

1. **Always dark** — `className="dark"`, no toggle. Zero FOUC.
2. **Static generation** — All pages pre-rendered at build time via `generateStaticParams`.
3. **Server components by default** — Only `"use client"` where interactivity is needed (tabs, scroll, search, confession form).
4. **CSS-first animations** — Motion/Framer Motion via Ebon UI components. No custom animation libraries.
5. **No page-level state for listings** — Revelations page uses client-side filtering/slicing (all data already loaded).
6. **Terminology**: "Temple" → "MeyImperium", "empire" → "imperium", "blog" → "revelations", "home" → "altar", "about" → "creed".
7. **Font split**: "Mey" uses Chakra Petch (white), "GOD" uses Ruthless Wreckin (red with glow). Top-left nav subtitle: "ARISE MeyHero" (Hero in Chakra Petch, red).
8. **Load More over Infinite Scroll** — The revelations listing uses a button, not scroll-triggered loading. Proven simpler and bug-free for this dataset size (~50 posts).

---

## Environment Variables

```
NEXT_PUBLIC_SITE_URL=https://meygod.com
NEXT_PUBLIC_SUPABASE_URL=https://ghkcqaqojnuapfgwoqbj.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service_role key>
```

`.env.local` is gitignored. `.env.example` has placeholders.

---

## Common Tasks

### Change accent color
Update `@theme` block in `globals.css` and do a find/replace across `src/` for all `rgba(255,6,6,...)` and `#ff0606`.

### Add a new Ebon UI component
Fetch from `https://ebonui.com/r/{component}.json`, extract the `.tsx` file, save to `src/components/ui/`.

### Update terminology
Search `src/` for the term you want to change. Use the Terminology section above.

### Deploy
Push to `main` branch. Vercel auto-deploys. The `next.config.ts` runs Velite build automatically during `next build`.

### Run tests
- `pnpm test` — Vitest unit tests (sigil geometry contract + vigil layout math)
- `pnpm test:e2e` — Playwright multi-viewport verification of `/festival/countdown` (starts its own dev server on port 3210)

### Tune The Vigil's composition
All spacing on the countdown screen derives from one scale variable solved from the viewport (`src/lib/vigil-layout.ts`). The title/sigil gap is the `TITLE_OVERLAP` constant (fraction of the sigil box height the title rises into). Change constants there — never add fixed-px margins to `CountdownClient.tsx`; the e2e suite asserts the overlap contract at 8 viewports.

---

## Notes for Future

- Giscus comments are wired but NOT active — needs a GitHub repo setup
- `scripts/patch-fiber-types.mjs` runs on `postinstall`: it strips the `never` members R3F v9 injects into `JSX.IntrinsicElements`, which otherwise breaks polymorphic `<Component as="div">` typing under @types/react 19.2 (the known R3F ecosystem bug). Don't remove the postinstall script.
- The countdown 3D sigil (`src/components/three/`) is built at runtime from `logo.svg` path data (extruded star/eye/pupil) — there is no GLB. The static `Sigil` SVG is the SSR/LCP/no-WebGL fallback; both fill the same `SIGIL_BOUNDS`-aspect box so the handoff is seamless.
- The `CornerGlow` component still exists but is not used (replaced by MatrixBackground)
- The `Pagination.tsx` component is only used on tag/category pages, not the main listing
- The `/api/rebuild` webhook is ready for MindfulLucidity to trigger redeploys on new journal entries
- When post count exceeds ~200, consider switching from Load More to `react-infinite-scroll-component`'s `useInfiniteScroll` hook

---

**Last updated**: August 2026  
**Reminder**: Update this file when you change the stack, add new routes, change terminology, or modify the design system tokens.
**Dungeon Master**: You are the DM. The site is your campaign setting. The user is the worldbuilder. Keep the lore alive. LARP first, code second.
