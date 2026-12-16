# MeyHero

Social media for heroes — the MeyHero front door recreated on the Mey
citadel stack (`@meymatrix/ui`, theme `water`). Live reference:
https://meyhero.meyempire.com

## Run

```sh
pnpm install
pnpm dev:hero        # http://localhost:3143
```

## Nav

The kit `MeyAxialNav` at its defaults — just the seven eyes (desktop top
bar, mobile bottom dock). Water is enthroned at center via an explicit
`order` row (axial origins only seat sun/lightning). App actions live in
the page, never in the nav row. (The live site's Customize panel was
retired by the owner and is not recreated.) See `src/components/HeroNav.tsx`.

## Theme

`water` (identity: water element) in `meymatrix/ui/src/themes/water/` —
dark-knight plates on the deep-sea void, electric-blue optics, gold
rationed to verified deeds. The composite night-sky stage (horizon glow,
wind currents, sky rays, sky spots, city skyline, embers canvas, grain)
is voiced in the pack and composed in `src/components/HeroStage.tsx`.
