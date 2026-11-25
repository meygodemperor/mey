"use client";

import { MeyShrineNav, type MeyShrineSigil, type MeySpellGlyph, type MeyMotion, type MeyEmblem } from "@meygod/core";

/* MeySigils read in the same order as the landing sections, with MeyVanguard
 * held at the centre. Order: Hero, Agency, Council · [MeyVanguard] · Alliance, Call, Academy. */

const LEFT: MeyShrineSigil[] = [
  { href: "#hero", label: "Hero", title: "MeyGod — Hero", brand: "god" },
  { href: "#agency", label: "Agency", title: "MeyFoundry — Agency", brand: "foundry" },
  { href: "#council", label: "Council", title: "MeyEmpire — Council", brand: "empire" },
];

const RIGHT: MeyShrineSigil[] = [
  { href: "#alliance", label: "Alliance", title: "MeyHero — Alliance", brand: "hero" },
  { href: "#call", label: "Call", title: "MeyBuddy — Call", brand: "buddy" },
  { href: "#academy", label: "Academy", title: "MeyCult — Academy", brand: "cult" },
];

const CENTER: MeyShrineSigil = {
  href: "/",
  label: "MeyVanguard",
  title: "MeyVanguard — Sword",
  brand: "vanguard",
};

/** The page spell: the landing page carries MeyVanguard alone. */
const SPELL: MeySpellGlyph[] = [{ brand: "vanguard", title: "MeyVanguard" }];

export default function MeyVanguardNav({ motion = "auto", brand }: { motion?: MeyMotion; brand?: MeyEmblem }) {
  return (
    <MeyShrineNav
      left={LEFT}
      right={RIGHT}
      center={CENTER}
      sequence={SPELL}
      motion={motion}
      brand={brand}
    />
  );
}
